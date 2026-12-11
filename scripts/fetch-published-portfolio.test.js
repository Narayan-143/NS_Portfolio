import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { tmpdir } from 'node:os';
import {
  generatePublishedPortfolio,
  SnapshotGenerationError,
} from './fetch-published-portfolio.js';

const API_BASE_URL = 'https://portfolio-api.example.test/api/v1';
const PUBLISHED_AT = '2026-12-11T10:11:12.000Z';

function apiPayload(overrides = {}) {
  return {
    success: true,
    data: {
      snapshot: {
        content: { personalInfo: { name: 'Published Name' }, projectsData: [] },
        assets: {
          portrait: { provider: 'local', resourceType: 'image', localPath: '/narayan-portrait.png' },
          resume: { provider: 'local', resourceType: 'document', localPath: '/resume.pdf' },
        },
        version: 7,
        publishedAt: PUBLISHED_AT,
        ...overrides,
      },
      privateToken: 'must-not-be-copied',
    },
    privateTopLevelValue: 'also-must-not-be-copied',
  };
}

function jsonResponse(payload, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => payload,
  };
}

async function withOutput(run) {
  const directory = await mkdtemp(join(tmpdir(), 'portfolio-snapshot-test-'));
  const outputPath = join(directory, 'public', 'published-portfolio.json');
  try {
    await run({ directory, outputPath });
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

test('successful API response writes a deterministic artifact with only the public snapshot fields', async () => {
  await withOutput(async ({ outputPath }) => {
    const logs = [];
    const artifact = await generatePublishedPortfolio({
      env: { PUBLISHED_PORTFOLIO_API_BASE_URL: API_BASE_URL },
      fetchImpl: async (url, options) => {
        assert.equal(url, `${API_BASE_URL}/public/portfolio`);
        assert.equal(options.method, 'GET');
        assert.equal(options.headers.Accept, 'application/json');
        return jsonResponse(apiPayload());
      },
      outputPath,
      logger: { info: (message) => logs.push(message) },
    });

    const serialized = await readFile(outputPath, 'utf8');
    assert.equal(serialized, `${JSON.stringify(artifact, null, 2)}\n`);
    assert.equal(artifact.source, 'published');
    assert.equal(artifact.snapshot.version, 7);
    assert.equal(artifact.snapshot.publishedAt, PUBLISHED_AT);
    assert.deepEqual(artifact.snapshot.content, apiPayload().data.snapshot.content);
    assert.deepEqual(artifact.snapshot.assets, apiPayload().data.snapshot.assets);
    assert.doesNotMatch(serialized, /privateToken|privateTopLevelValue|must-not-be-copied/);
    assert.ok(logs.some((message) => message.includes('version 7')));
  });
});

test('published version and timestamp retain their exact API values', async () => {
  await withOutput(async ({ outputPath }) => {
    const timestamp = '2025-01-02T03:04:05.123+05:30';
    await generatePublishedPortfolio({
      env: { PUBLISHED_PORTFOLIO_API_BASE_URL: API_BASE_URL },
      fetchImpl: async () => jsonResponse(apiPayload({ version: 42, publishedAt: timestamp })),
      outputPath,
      logger: { info() {} },
    });
    const saved = JSON.parse(await readFile(outputPath, 'utf8'));
    assert.equal(saved.snapshot.version, 42);
    assert.equal(saved.snapshot.publishedAt, timestamp);
  });
});

test('a later successful generation atomically replaces a complete prior artifact', async () => {
  await withOutput(async ({ outputPath }) => {
    await mkdir(dirname(outputPath), { recursive: true });
    await writeFile(outputPath, 'old complete artifact\n', 'utf8');
    await generatePublishedPortfolio({
      env: { PUBLISHED_PORTFOLIO_API_BASE_URL: API_BASE_URL },
      fetchImpl: async () => jsonResponse(apiPayload()),
      outputPath,
      logger: { info() {} },
    });
    const saved = JSON.parse(await readFile(outputPath, 'utf8'));
    assert.equal(saved.source, 'published');
    assert.equal(saved.snapshot.version, 7);
  });
});

test('404 requires explicit first-deployment opt-in and writes a clearly marked local-fallback artifact', async () => {
  await withOutput(async ({ outputPath }) => {
    const fetchImpl = async () => jsonResponse({ success: false }, 404);
    await assert.rejects(generatePublishedPortfolio({
      env: { PUBLISHED_PORTFOLIO_API_BASE_URL: API_BASE_URL },
      fetchImpl,
      outputPath,
      logger: { info() {} },
    }), /no published snapshot/);

    const artifact = await generatePublishedPortfolio({
      env: { PUBLISHED_PORTFOLIO_API_BASE_URL: API_BASE_URL },
      fetchImpl,
      outputPath,
      allowUnpublished: true,
      logger: { info() {} },
    });
    assert.deepEqual(artifact, { source: 'local-fallback', snapshot: null });
    assert.deepEqual(JSON.parse(await readFile(outputPath, 'utf8')), artifact);
  });
});

test('HTTP 500 fails generation and leaves an existing artifact unchanged', async () => {
  await withOutput(async ({ outputPath }) => {
    const prior = '{"source":"published","snapshot":{"version":6}}\n';
    await mkdir(dirname(outputPath), { recursive: true });
    await writeFile(outputPath, prior, 'utf8');
    await assert.rejects(generatePublishedPortfolio({
      env: { PUBLISHED_PORTFOLIO_API_BASE_URL: API_BASE_URL },
      fetchImpl: async () => jsonResponse({ error: 'internal' }, 500),
      outputPath,
      logger: { info() {} },
    }), /HTTP 500/);
    assert.equal(await readFile(outputPath, 'utf8'), prior);
  });
});

test('network failure fails generation without exposing the underlying error', async () => {
  await withOutput(async ({ outputPath }) => {
    const logs = [];
    await assert.rejects(generatePublishedPortfolio({
      env: { PUBLISHED_PORTFOLIO_API_BASE_URL: API_BASE_URL },
      fetchImpl: async () => { throw new Error('network failed with private-token-value'); },
      outputPath,
      logger: { info: (message) => logs.push(message) },
    }), (error) => error instanceof SnapshotGenerationError && /Could not reach/.test(error.message));
    assert.doesNotMatch(logs.join('\n'), /private-token-value|example\.test/);
  });
});

test('request timeout fails generation', async () => {
  await withOutput(async ({ outputPath }) => {
    await assert.rejects(generatePublishedPortfolio({
      env: { PUBLISHED_PORTFOLIO_API_BASE_URL: API_BASE_URL },
      fetchImpl: async (_url, { signal }) => new Promise((_resolve, reject) => {
        signal.addEventListener('abort', () => reject(new Error('aborted')), { once: true });
      }),
      outputPath,
      timeoutMs: 5,
      logger: { info() {} },
    }), /timed out/);
  });
});

test('malformed JSON fails generation and does not replace a prior artifact', async () => {
  await withOutput(async ({ outputPath }) => {
    const prior = 'known-good-artifact\n';
    await mkdir(dirname(outputPath), { recursive: true });
    await writeFile(outputPath, prior, 'utf8');
    await assert.rejects(generatePublishedPortfolio({
      env: { PUBLISHED_PORTFOLIO_API_BASE_URL: API_BASE_URL },
      fetchImpl: async () => ({ ok: true, status: 200, json: async () => { throw new SyntaxError('bad json'); } }),
      outputPath,
      logger: { info() {} },
    }), /invalid JSON/);
    assert.equal(await readFile(outputPath, 'utf8'), prior);
  });
});

test('unexpected envelopes and incomplete snapshot fields are rejected', async () => {
  const invalidPayloads = [
    { success: false, data: { snapshot: apiPayload().data.snapshot } },
    { success: true, data: {} },
    apiPayload({ content: null }),
    apiPayload({ content: { personalInfo: {} } }),
    apiPayload({ assets: undefined }),
    apiPayload({ assets: { portrait: {}, resume: 'invalid' } }),
    apiPayload({ version: 0 }),
    apiPayload({ version: 1.5 }),
    apiPayload({ publishedAt: 'not-a-date' }),
  ];

  for (const payload of invalidPayloads) {
    await withOutput(async ({ outputPath }) => {
      await assert.rejects(generatePublishedPortfolio({
        env: { PUBLISHED_PORTFOLIO_API_BASE_URL: API_BASE_URL },
        fetchImpl: async () => jsonResponse(payload),
        outputPath,
        logger: { info() {} },
      }), SnapshotGenerationError);
    });
  }
});

test('missing or credential-bearing API base URLs fail without logging secret values', async () => {
  await withOutput(async ({ outputPath }) => {
    const logs = [];
    await assert.rejects(generatePublishedPortfolio({
      env: { PUBLISHED_PORTFOLIO_API_BASE_URL: 'https://user:private-secret@example.test/api/v1' },
      outputPath,
      logger: { info: (message) => logs.push(message), error: (message) => logs.push(message) },
    }), SnapshotGenerationError);
    assert.doesNotMatch(logs.join('\n'), /private-secret|example\.test/);
    await assert.rejects(generatePublishedPortfolio({ env: {}, outputPath, logger: { info() {} } }), /PUBLISHED_PORTFOLIO_API_BASE_URL/);
  });
});
