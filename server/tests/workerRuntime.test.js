import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const launcher = path.join(root, 'scripts', 'dev-worker.js');

async function reservePort() {
  const server = createServer();
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const { port } = server.address();
  await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  return port;
}

test('Wrangler starts cleanly without dotenv bindings and serves Worker routes and assets', { timeout: 45_000 }, async () => {
  const port = await reservePort();
  const baseUrl = `http://127.0.0.1:${port}`;
  const child = spawn(process.execPath, [
    launcher, '--ip', '127.0.0.1', '--port', String(port),
    '--var', 'FRONTEND_ORIGIN:http://localhost:3000',
  ], {
    cwd: root,
    env: {
      ...process.env,
      CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV: 'false',
      CLOUDFLARE_INCLUDE_PROCESS_ENV: 'false',
      WRANGLER_SEND_METRICS: 'false',
      XDG_CONFIG_HOME: path.join(tmpdir(), `portfolio-wrangler-test-${process.pid}`),
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let logs = '';
  child.stdout.on('data', (chunk) => { logs += chunk.toString(); });
  child.stderr.on('data', (chunk) => { logs += chunk.toString(); });
  const closed = new Promise((resolve) => child.once('close', (code, signal) => resolve({ code, signal })));

  try {
    const deadline = Date.now() + 30_000;
    let healthResponse;
    while (Date.now() < deadline) {
      if (child.exitCode !== null) break;
      try {
        healthResponse = await fetch(`${baseUrl}/health`, { signal: AbortSignal.timeout(1_000) });
        if (healthResponse.status === 200) break;
      } catch {}
      await new Promise((resolve) => setTimeout(resolve, 150));
    }

    assert.ok(healthResponse?.status === 200, `Worker did not become ready. Wrangler exit=${child.exitCode}; logs:\n${logs}`);
    assert.match(logs, /Ready on http:\/\/127\.0\.0\.1:/);
    assert.doesNotMatch(logs, /express-rate-limit: .*error during store initialization|Disallowed operation called within global scope/);
    assert.doesNotMatch(logs, /Using secrets defined in \.env|env\.VITE_EMAILJS_/);

    const rootResponse = await fetch(`${baseUrl}/`);
    const rootHtml = await rootResponse.text();
    assert.equal(rootResponse.status, 200);
    assert.match(rootResponse.headers.get('content-type') ?? '', /text\/html/);
    assert.match(rootHtml, /<div id="root"><\/div>/);

    const adminResponse = await fetch(`${baseUrl}/admin`);
    assert.equal(adminResponse.status, 200);
    assert.match(adminResponse.headers.get('content-type') ?? '', /text\/html/);
    assert.match(await adminResponse.text(), /<div id="root"><\/div>/);

    const assetMatch = rootHtml.match(/(?:src|href)="([^"]+\.(?:js|css))"/);
    assert.ok(assetMatch, 'production HTML should reference a real JS or CSS asset');
    const assetResponse = await fetch(new URL(assetMatch[1], baseUrl));
    assert.equal(assetResponse.status, 200);
    assert.match(assetResponse.headers.get('content-type') ?? '', /javascript|css/);

    const checkedHealth = await fetch(`${baseUrl}/health`);
    assert.equal(checkedHealth.status, 200);
    assert.match(checkedHealth.headers.get('content-type') ?? '', /application\/json/);
    assert.deepEqual(await checkedHealth.json(), { success: true, data: { status: 'ok' } });

    const unknownApiResponse = await fetch(`${baseUrl}/api/no-such-route`);
    assert.equal(unknownApiResponse.status, 404);
    assert.match(unknownApiResponse.headers.get('content-type') ?? '', /application\/json/);
    assert.deepEqual(await unknownApiResponse.json(), {
      success: false,
      error: { code: 'NOT_FOUND', message: 'The requested endpoint was not found.' },
    });

    const loginStatuses = [];
    for (let attempt = 0; attempt < 11; attempt += 1) {
      const response = await fetch(`${baseUrl}/api/v1/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: 'http://localhost:3000',
          'CF-Connecting-IP': '203.0.113.42',
        },
        body: '{}',
      });
      loginStatuses.push(response.status);
      if (attempt < 10) assert.equal(response.status, 400);
      else assert.equal(response.status, 429);
    }
    assert.deepEqual(loginStatuses, [...Array(10).fill(400), 429]);
  } finally {
    if (child.exitCode === null) child.kill('SIGTERM');
    await Promise.race([closed, new Promise((resolve) => setTimeout(resolve, 5_000))]);
    if (child.exitCode === null) child.kill('SIGKILL');
  }
});
