import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  createPublishedArtifactView,
  fetchPublishedPortfolioArtifact,
  getPublishedPortfolioArtifact,
  validatePublishedArtifact,
} from './publishedPortfolio.js';
import { createLocalPortfolioView } from './portfolioDataView.js';

const publishedAt = '2026-12-11T10:11:12.000Z';

function publishedArtifact(overrides = {}) {
  return {
    source: 'published',
    snapshot: {
      content: {
        personalInfo: { name: 'Published Name', role: 'Published role' },
        projectsData: [{ id: 'published-project', title: 'Published project' }],
      },
      assets: {
        portrait: { provider: 'cloudinary', resourceType: 'image', secureUrl: 'https://media.example/published.png' },
        resume: { provider: 'cloudinary', resourceType: 'document', secureUrl: 'https://media.example/published.pdf' },
      },
      version: 23,
      publishedAt,
      ...overrides,
    },
  };
}

const jsonResponse = (body, status = 200) => ({
  ok: status >= 200 && status < 300,
  status,
  json: async () => body,
});

test('production artifact fetch requests only the same-origin static JSON once and validates it', async () => {
  const requests = [];
  const artifact = await fetchPublishedPortfolioArtifact({
    fetchImpl: async (...args) => {
      requests.push(args);
      return jsonResponse(publishedArtifact());
    },
  });

  assert.equal(requests.length, 1);
  assert.equal(requests[0][0], '/published-portfolio.json');
  assert.deepEqual(requests[0][1], {
    method: 'GET', headers: { Accept: 'application/json' }, cache: 'no-cache',
  });
  assert.deepEqual(artifact, publishedArtifact());
});

test('the artifact request is shared for the lifetime of the page module', async () => {
  let requestCount = 0;
  const fetchImpl = async () => {
    requestCount += 1;
    return jsonResponse(publishedArtifact());
  };
  const first = await getPublishedPortfolioArtifact({ fetchImpl });
  const second = await getPublishedPortfolioArtifact({ fetchImpl });
  assert.equal(requestCount, 1);
  assert.deepEqual(second, first);
});

test('published content and assets use the existing mapper without merging local section content', () => {
  const view = createPublishedArtifactView(publishedArtifact());
  assert.equal(view.personalInfo.name, 'Published Name');
  assert.deepEqual(view.projectsData, [{ id: 'published-project', title: 'Published project' }]);
  assert.deepEqual(view.skillsData, []);
  assert.equal(view.assets.portrait.secureUrl, 'https://media.example/published.png');
  assert.equal(view.assets.resume.secureUrl, 'https://media.example/published.pdf');
  assert.equal(view.isPublishedContent, true);
  assert.equal(view.contentMode, 'public');
});

test('published version and timestamp are retained in the portfolio view', () => {
  const view = createPublishedArtifactView(publishedArtifact());
  assert.equal(view.version, 23);
  assert.equal(view.publishedAt, publishedAt);
});

test('the explicit unpublished marker selects the complete local portfolio fallback', () => {
  const artifact = validatePublishedArtifact({ source: 'local-fallback', snapshot: null });
  const view = createPublishedArtifactView(artifact);
  const local = createLocalPortfolioView({ dataStatus: 'unpublished' });
  assert.equal(view.dataStatus, 'unpublished');
  assert.deepEqual(view.projectsData, local.projectsData);
  assert.equal(view.isPublishedContent, false);
});

test('missing artifacts produce a diagnostic fallback error instead of unpublished status', async () => {
  await assert.rejects(fetchPublishedPortfolioArtifact({
    fetchImpl: async () => jsonResponse({}, 404),
  }), /artifact is missing/);
  assert.equal(createLocalPortfolioView({ dataStatus: 'fallback-error' }).dataStatus, 'fallback-error');
});

test('malformed JSON and invalid artifact shapes are rejected', async () => {
  await assert.rejects(fetchPublishedPortfolioArtifact({
    fetchImpl: async () => ({ ok: true, status: 200, json: async () => { throw new SyntaxError('invalid'); } }),
  }), /invalid JSON/);

  for (const artifact of [
    null,
    { source: 'local-fallback', snapshot: {} },
    { source: 'published', snapshot: null },
    publishedArtifact({ version: 0 }),
    publishedArtifact({ publishedAt: 'not-a-date' }),
    publishedArtifact({ content: { personalInfo: {} } }),
    publishedArtifact({ assets: { portrait: {}, resume: 'invalid' } }),
  ]) {
    assert.throws(() => validatePublishedArtifact(artifact));
  }
});

test('production data loader and public context do not call the backend published endpoint', async () => {
  const requests = [];
  await fetchPublishedPortfolioArtifact({
    fetchImpl: async (url) => {
      requests.push(url);
      return jsonResponse(publishedArtifact());
    },
  });
  assert.deepEqual(requests, ['/published-portfolio.json']);

  const context = await readFile(new URL('./PortfolioDataContext.jsx', import.meta.url), 'utf8');
  const productionStart = context.indexOf('if (import.meta.env.PROD)');
  const developmentStart = context.indexOf('    let active = true;\n    let controller', productionStart);
  const productionBranch = context.slice(productionStart, developmentStart);
  assert.match(productionBranch, /getPublishedPortfolioArtifact\(\)/);
  assert.doesNotMatch(productionBranch, /portfolioApi\.getPublishedPortfolio|\/public\/portfolio/);
});

test('public focus and visibility refresh listeners stay outside the production artifact path', async () => {
  const context = await readFile(new URL('./PortfolioDataContext.jsx', import.meta.url), 'utf8');
  const productionStart = context.indexOf('if (import.meta.env.PROD)');
  const developmentListeners = context.indexOf("window.addEventListener('focus', onPageActive)");
  assert.ok(productionStart >= 0 && developmentListeners > productionStart);
  assert.match(context.slice(productionStart, developmentListeners), /return \(\) => \{ active = false; \};/);
});

test('admin draft preview continues to load protected draft or historical version data', async () => {
  const preview = await readFile(new URL('../admin/pages/PreviewPage.jsx', import.meta.url), 'utf8');
  assert.match(preview, /portfolioApi\.previewDraft\(\{ force: true \}\)/);
  assert.match(preview, /portfolioApi\.getVersion\(version\)/);
  assert.match(preview, /<Home mode="preview" portfolioContent=\{snapshot\.content\} assets=\{snapshot\.assets\}/);
});

test('development retains its existing backend published-data loader', async () => {
  const context = await readFile(new URL('./PortfolioDataContext.jsx', import.meta.url), 'utf8');
  assert.match(context, /portfolioApi\.getPublishedPortfolio\(\{ signal: requestController\.signal \}\)/);
  assert.match(context, /window\.addEventListener\('focus', onPageActive\)/);
  assert.match(context, /document\.addEventListener\('visibilitychange', onPageActive\)/);
});
