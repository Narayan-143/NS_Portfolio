import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { IsolateRateLimitStore } from '../src/middleware/isolateRateLimitStore.js';
import {
  API_RATE_LIMIT,
  LOGIN_RATE_LIMIT,
  MEDIA_UPLOAD_RATE_LIMIT,
  createRateLimitMiddleware,
} from '../src/middleware/rateLimitPolicies.js';

const policies = [
  ['API', API_RATE_LIMIT, 120, 60_000],
  ['login', LOGIN_RATE_LIMIT, 10, 15 * 60_000],
  ['media upload', MEDIA_UPLOAD_RATE_LIMIT, 20, 60_000],
];

for (const [name, policy, limit, windowMs] of policies) {
  test(`${name} limiter preserves its limit, window, headers, and expiry`, async () => {
    assert.equal(policy.limit, limit);
    assert.equal(policy.windowMs, windowMs);
    assert.equal(policy.standardHeaders, 'draft-8');
    assert.equal(policy.legacyHeaders, false);
    assert.equal(policy.keyGenerator, undefined);
    assert.equal(policy.skip, undefined);
    assert.equal(policy.skipFailedRequests, undefined);
    assert.equal(policy.skipSuccessfulRequests, undefined);

    let now = 1_000_000;
    const originalNow = Date.now;
    Date.now = () => now;
    try {
      const app = express();
      app.get('/limited', createRateLimitMiddleware(policy, () => new IsolateRateLimitStore()), (_req, res) => {
        res.status(200).json({ success: true });
      });

      for (let hit = 0; hit < limit; hit += 1) {
        const allowed = await request(app).get('/limited');
        assert.equal(allowed.status, 200, `request ${hit + 1} should be allowed`);
      }

      const rejected = await request(app).get('/limited');
      assert.equal(rejected.status, 429);
      assert.match(rejected.headers['ratelimit-policy'], new RegExp(`q=${limit}; w=${windowMs / 1000}`));
      assert.ok(rejected.headers['ratelimit']);
      assert.ok(rejected.headers['retry-after']);
      if (policy === LOGIN_RATE_LIMIT) {
        assert.deepEqual(rejected.body, policy.message);
      } else {
        assert.equal(rejected.text, 'Too many requests, please try again later.');
      }

      now += windowMs;
      const expired = await request(app).get('/limited');
      assert.equal(expired.status, 200);
    } finally {
      Date.now = originalNow;
    }
  });
}

test('default IP key generation keeps different clients on independent counters', async () => {
  const app = express();
  app.set('trust proxy', 'loopback');
  const limiter = createRateLimitMiddleware(
    { ...API_RATE_LIMIT, limit: 1 },
    () => new IsolateRateLimitStore(),
  );
  app.get('/by-client', limiter, (_req, res) => res.sendStatus(200));

  assert.equal((await request(app).get('/by-client').set('X-Forwarded-For', '203.0.113.10')).status, 200);
  assert.equal((await request(app).get('/by-client').set('X-Forwarded-For', '203.0.113.10')).status, 429);
  assert.equal((await request(app).get('/by-client').set('X-Forwarded-For', '203.0.113.11')).status, 200);
});

test('separate isolate-local stores can count the same request in stacked limiters', async () => {
  const app = express();
  const outerLimiter = createRateLimitMiddleware(
    { ...API_RATE_LIMIT, limit: 2 },
    () => new IsolateRateLimitStore(),
  );
  const innerLimiter = createRateLimitMiddleware(
    { ...LOGIN_RATE_LIMIT, limit: 2 },
    () => new IsolateRateLimitStore(),
  );
  app.use('/api', outerLimiter);
  app.post('/api/login', innerLimiter, (_req, res) => res.sendStatus(200));

  assert.equal((await request(app).post('/api/login')).status, 200);
  assert.equal((await request(app).post('/api/login')).status, 200);
  assert.equal((await request(app).post('/api/login')).status, 429);
});

test('createApp gives each of its three limiters a distinct Worker store', () => {
  const instances = [];
  const originalSetInterval = globalThis.setInterval;
  globalThis.setInterval = () => { throw new Error('setInterval is unavailable'); };
  try {
    createApp({
      config: {
        nodeEnv: 'test', isProduction: false, sessionSecret: 'test-secret',
        frontendOrigins: [], sessionTtlHours: 8,
      },
      rateLimitStoreFactory: () => {
        const store = new IsolateRateLimitStore();
        instances.push(store);
        return store;
      },
    });
  } finally {
    globalThis.setInterval = originalSetInterval;
  }
  assert.equal(instances.length, 3);
  assert.equal(new Set(instances).size, 3);
});
