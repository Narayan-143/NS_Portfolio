import test from 'node:test';
import assert from 'node:assert/strict';
import { IsolateRateLimitStore } from '../src/middleware/isolateRateLimitStore.js';

test('initializes and enforces a fixed window without using timers', async () => {
  const originalSetInterval = globalThis.setInterval;
  globalThis.setInterval = () => { throw new Error('setInterval is unavailable'); };
  try {
    let now = 10_000;
    const store = new IsolateRateLimitStore({ now: () => now });
    store.init({ windowMs: 1_000 });
    assert.equal(store.localKeys, true);

    assert.deepEqual(await store.increment('client-a'), {
      totalHits: 1,
      resetTime: new Date(11_000),
    });
    assert.equal((await store.increment('client-a')).totalHits, 2);
    assert.equal((await store.increment('client-b')).totalHits, 1);

    now = 11_000;
    assert.equal(await store.get('client-a'), undefined);
    assert.equal((await store.increment('client-a')).totalHits, 1);
    assert.equal((await store.get('client-a')).resetTime.getTime(), 12_000);
  } finally {
    globalThis.setInterval = originalSetInterval;
  }
});

test('supports decrement, reset, and independent client keys', async () => {
  const store = new IsolateRateLimitStore({ now: () => 20_000 });
  store.init({ windowMs: 5_000 });
  await store.increment('client-a');
  await store.increment('client-a');
  await store.increment('client-b');
  await store.decrement('client-a');

  assert.equal((await store.get('client-a')).totalHits, 1);
  assert.equal((await store.get('client-b')).totalHits, 1);
  await store.resetKey('client-a');
  assert.equal(await store.get('client-a'), undefined);
  assert.equal((await store.get('client-b')).totalHits, 1);
  await store.resetAll();
  assert.equal(store.size, 0);
});

test('sweeps expired keys periodically during traffic', async () => {
  let now = 30_000;
  const store = new IsolateRateLimitStore({ now: () => now });
  store.init({ windowMs: 1_000 });
  for (let index = 0; index < 256; index += 1) await store.increment(`old-${index}`);
  assert.equal(store.size, 256);

  now = 31_000;
  for (let index = 0; index < 256; index += 1) await store.increment(`new-${index}`);
  assert.equal(store.size, 256);
});
