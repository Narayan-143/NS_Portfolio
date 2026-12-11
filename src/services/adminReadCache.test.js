import test from 'node:test';
import assert from 'node:assert/strict';
import { AdminReadCache } from './adminReadCache.js';

test('deduplicates pending reads and serves fresh cached values', async () => {
  const cache = new AdminReadCache();
  let calls = 0;
  const loader = async () => { calls += 1; return { value: calls }; };
  const [first, concurrent] = await Promise.all([cache.get('draft', loader), cache.get('draft', loader)]);
  assert.equal(calls, 1);
  assert.deepEqual(first, concurrent);
  assert.deepEqual(await cache.get('draft', loader), { value: 1 });
  assert.equal(calls, 1);
});

test('supports forced refresh, TTL expiry, and mutation/logout clearing', async () => {
  let now = 10;
  const cache = new AdminReadCache({ ttlMs: 20, now: () => now });
  let calls = 0;
  const loader = async () => ++calls;
  assert.equal(await cache.get('versions', loader), 1);
  assert.equal(await cache.get('versions', loader, { force: true }), 2);
  now = 31;
  assert.equal(await cache.get('versions', loader), 3);
  cache.clear(); // Mutations and logout clear the admin read cache.
  assert.equal(await cache.get('versions', loader), 4);
});

test('failed requests are not retained in the cache', async () => {
  const cache = new AdminReadCache();
  await assert.rejects(cache.get('draft', async () => { throw new Error('failed'); }), /failed/);
  assert.equal(await cache.get('draft', async () => 'recovered'), 'recovered');
});
