import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createVercelDeploymentService, deploymentPolicy } from '../src/services/vercelDeploymentService.js';

const hookUrl = 'https://api.vercel.com/v1/integrations/deploy/project/hook-secret-value';
const productionUrl = 'https://portfolio.example.test';

function artifact(version) {
  return {
    source: 'published',
    snapshot: {
      content: { personalInfo: { name: 'Public Name' } },
      assets: { portrait: {}, resume: {} },
      version,
      publishedAt: '2026-12-11T10:11:12.000Z',
    },
  };
}

function jsonResponse(body, status = 200) {
  return { ok: status >= 200 && status < 300, status, json: async () => body };
}

function stateModels({ version = 4, deployment = {} } = {}) {
  const state = {
    _id: 'state-1', key: 'portfolio', currentVersion: version,
    activePublishedSnapshotId: version ? `published-${version}` : null,
    deployment: version ? {
      publishedVersion: version, status: 'pending', attempts: 0, verificationAttempts: 0,
      lastAttemptAt: null, nextRetryAt: new Date('2026-12-11T10:11:12.000Z'), lastError: '',
      deployHookAcceptedAt: null, productionVerifiedAt: null, deployedVersion: null,
      claimId: null, claimExpiresAt: null,
      ...deployment,
    } : undefined,
  };
  const valueAt = (obj, path) => path.split('.').reduce((value, key) => value?.[key], obj);
  const matches = (obj, filter) => Object.entries(filter || {}).every(([key, expected]) => {
    if (key === '$or') return expected.some((branch) => matches(obj, branch));
    const value = valueAt(obj, key);
    if (expected && typeof expected === 'object' && !(expected instanceof Date)) return Object.entries(expected).every(([operator, operand]) => {
      if (operator === '$lte') return value != null && value <= operand;
      if (operator === '$exists') return operand ? value !== undefined : value === undefined;
      if (operator === '$in') return operand.includes(value);
      return false;
    });
    if (expected === null) return value == null;
    return String(value) === String(expected);
  });
  const setAt = (obj, path, value) => {
    const keys = path.split('.');
    const last = keys.pop();
    const target = keys.reduce((current, key) => current[key] ||= {}, obj);
    target[last] = structuredClone(value);
  };
  const apply = (obj, update) => {
    for (const [key, value] of Object.entries(update.$set || {})) setAt(obj, key, value);
    for (const [key, value] of Object.entries(update.$inc || {})) setAt(obj, key, (valueAt(obj, key) || 0) + value);
    for (const key of Object.keys(update.$unset || {})) {
      const keys = key.split('.');
      const last = keys.pop();
      const target = keys.reduce((current, part) => current?.[part], obj);
      if (target) delete target[last];
    }
  };
  const query = (value) => ({ then: (resolve, reject) => Promise.resolve(value).then(resolve, reject) });
  const calls = [];
  const PublishingState = {
    findOne: () => query(state),
    findOneAndUpdate: async (filter, update) => {
      calls.push({ filter: structuredClone(filter), update: structuredClone(update) });
      if (!matches(state, filter)) return null;
      apply(state, update);
      return state;
    },
    updateOne: async (filter, update) => {
      calls.push({ filter: structuredClone(filter), update: structuredClone(update) });
      if (!matches(state, filter)) return { modifiedCount: 0 };
      apply(state, update);
      return { modifiedCount: 1 };
    },
  };
  return { state, calls, PublishingState };
}

function makeService(options = {}) {
  const models = options.models || stateModels(options.stateOptions);
  let clock = new Date('2026-12-11T10:11:12.000Z');
  const service = createVercelDeploymentService({
    PublishingState: models.PublishingState,
    config: { vercelDeployHookUrl: hookUrl, vercelProductionUrl: productionUrl, ...options.config },
    fetchImpl: options.fetchImpl || (async () => jsonResponse({ job: { state: 'PENDING' } })),
    now: options.now || (() => clock),
    hookTimeoutMs: options.hookTimeoutMs,
    productionTimeoutMs: options.productionTimeoutMs,
    setIntervalImpl: options.setIntervalImpl,
    clearIntervalImpl: options.clearIntervalImpl,
  });
  return { ...models, service, setNow: (value) => { clock = new Date(value); } };
}

test('an accepted hook changes status to deploying, not deployed', async () => {
  const urls = [];
  const { service, state } = makeService({ fetchImpl: async (url) => { urls.push(url); return jsonResponse({ job: { state: 'PENDING' } }); } });
  await service.processOnce();
  assert.equal(state.deployment.status, 'deploying');
  assert.ok(state.deployment.deployHookAcceptedAt instanceof Date);
  assert.equal(state.deployment.deployedVersion, null);
  assert.equal(urls.length, 1);
  assert.equal(urls[0], hookUrl);
});

test('hook failure is sanitized and leaves a durable retryable intent', async () => {
  const logs = [];
  const { service, state } = makeService({ fetchImpl: async () => { throw new Error(`network error for ${hookUrl}`); } });
  service.logger = { error: (value) => logs.push(value) };
  await service.processOnce();
  assert.equal(state.deployment.status, 'pending');
  assert.equal(state.deployment.attempts, 1);
  assert.equal(state.deployment.nextRetryAt.getTime(), Date.parse('2026-12-11T10:11:42.000Z'));
  assert.doesNotMatch(JSON.stringify(state.deployment), /hook-secret-value/);
  assert.doesNotMatch(logs.join(' '), /hook-secret-value/);
});

test('hook timeout leaves retryable state without exposing the hook URL', async () => {
  const { service, state } = makeService({
    hookTimeoutMs: 5,
    fetchImpl: async (_url, { signal }) => new Promise((resolve) => signal.addEventListener('abort', () => resolve(jsonResponse({}, 202)), { once: true })),
  });
  await service.processOnce();
  assert.equal(state.deployment.status, 'pending');
  assert.match(state.deployment.lastError, /timed out/);
  assert.doesNotMatch(state.deployment.lastError, /hook-secret-value/);
});

test('atomic claims prevent two dispatcher instances from sending the same pending hook', async () => {
  const models = stateModels();
  let hookCalls = 0;
  const fetchImpl = async () => { hookCalls += 1; return jsonResponse({}); };
  const first = makeService({ models, fetchImpl }).service;
  const second = makeService({ models, fetchImpl }).service;
  await Promise.all([first.processOnce(), second.processOnce()]);
  assert.equal(hookCalls, 1);
  assert.equal(models.state.deployment.status, 'deploying');
});

test('an expired claim can be recovered by a later dispatcher', async () => {
  const { service, state } = makeService({ stateOptions: { deployment: {
    claimId: 'expired-claim', claimExpiresAt: new Date('2026-12-11T10:10:00.000Z'),
  } } });
  await service.processOnce();
  assert.equal(state.deployment.status, 'deploying');
  assert.equal(state.deployment.claimId, undefined);
});

test('startup reconciliation creates recoverable intent for an already-published legacy state', async () => {
  const models = stateModels();
  delete models.state.deployment;
  const service = createVercelDeploymentService({
    PublishingState: models.PublishingState,
    config: { vercelDeployHookUrl: hookUrl, vercelProductionUrl: productionUrl },
    now: () => new Date('2026-12-11T10:11:12.000Z'),
    fetchImpl: async () => jsonResponse({}),
  });
  await service.processOnce();
  assert.equal(models.state.deployment.publishedVersion, 4);
  assert.equal(models.state.deployment.status, 'deploying');
  assert.equal(models.state.deployment.attempts, 1);
});

test('retry reuses the current publication and does not increment its version', async () => {
  const { service, state } = makeService({ stateOptions: { deployment: { status: 'failed', lastError: 'Build did not verify.' } } });
  const result = await service.retryCurrent();
  assert.equal(result.status, 'pending');
  assert.equal(state.currentVersion, 4);
  assert.equal(state.deployment.publishedVersion, 4);
  assert.equal(state.deployment.attempts, 0);
});

test('trigger retries use bounded exponential backoff and eventually become failed', async () => {
  const { service, state, setNow } = makeService({ fetchImpl: async () => jsonResponse({}, 503) });
  for (let attempt = 1; attempt <= deploymentPolicy.maxTriggerAttempts; attempt += 1) {
    await service.processOnce();
    assert.equal(state.deployment.attempts, attempt);
    if (attempt < deploymentPolicy.maxTriggerAttempts) {
      assert.equal(state.deployment.status, 'pending');
      setNow(state.deployment.nextRetryAt);
    }
  }
  assert.equal(state.deployment.status, 'failed');
  assert.equal(state.deployment.nextRetryAt, null);
  assert.equal(state.deployment.lastError, 'Vercel Deploy Hook returned HTTP 503.');
});

test('a matching production artifact marks only the current version deployed', async () => {
  const { service, state } = makeService({
    stateOptions: { deployment: { status: 'deploying', deployHookAcceptedAt: new Date(), nextRetryAt: new Date('2026-12-11T10:11:11.000Z') } },
    fetchImpl: async (url) => {
      assert.match(url, /^https:\/\/portfolio\.example\.test\/published-portfolio\.json\?/);
      return jsonResponse(artifact(4));
    },
  });
  await service.processOnce();
  assert.equal(state.deployment.status, 'deployed');
  assert.equal(state.deployment.deployedVersion, 4);
  assert.ok(state.deployment.productionVerifiedAt instanceof Date);
});

test('an older production artifact remains deploying and schedules reconciliation', async () => {
  const { service, state } = makeService({
    stateOptions: { deployment: { status: 'deploying', nextRetryAt: new Date('2026-12-11T10:11:11.000Z') } },
    fetchImpl: async () => jsonResponse(artifact(3)),
  });
  await service.processOnce();
  assert.equal(state.deployment.status, 'deploying');
  assert.equal(state.deployment.deployedVersion, null);
  assert.equal(state.deployment.verificationAttempts, 1);
  assert.match(state.deployment.lastError, /serves version 3; waiting for version 4/);
  assert.ok(state.deployment.nextRetryAt > new Date('2026-12-11T10:11:12.000Z'));
});

test('a stale build cannot mark a newer publication deployed', async () => {
  const models = stateModels({ deployment: { status: 'deploying', nextRetryAt: new Date('2026-12-11T10:11:11.000Z') } });
  const service = createVercelDeploymentService({
    PublishingState: models.PublishingState,
    config: { vercelDeployHookUrl: hookUrl, vercelProductionUrl: productionUrl },
    now: () => new Date('2026-12-11T10:11:12.000Z'),
    fetchImpl: async () => {
      models.state.currentVersion = 5;
      models.state.activePublishedSnapshotId = 'published-5';
      models.state.deployment = { publishedVersion: 5, status: 'pending', attempts: 0, nextRetryAt: new Date() };
      return jsonResponse(artifact(4));
    },
  });
  await service.processOnce();
  assert.equal(models.state.currentVersion, 5);
  assert.equal(models.state.deployment.status, 'pending');
  assert.equal(models.state.deployment.deployedVersion, undefined);
});

test('periodic reconciliation detects an older deployment promoted after a newer version was verified', async () => {
  let hookCalls = 0;
  const { service, state } = makeService({
    stateOptions: { deployment: {
      status: 'deployed', deployedVersion: 4, productionVerifiedAt: new Date('2026-12-11T10:10:00.000Z'),
      nextRetryAt: new Date('2026-12-11T10:11:11.000Z'),
    } },
    fetchImpl: async (url) => {
      if (url === hookUrl) { hookCalls += 1; return jsonResponse({}); }
      return jsonResponse(artifact(3));
    },
  });
  await service.processOnce();
  assert.equal(state.deployment.status, 'pending');
  assert.match(state.deployment.lastError, /re-deploying version 4/);
  assert.equal(state.deployment.nextRetryAt.getTime(), Date.parse('2026-12-11T10:11:12.000Z'));
  await service.processOnce();
  assert.equal(hookCalls, 1);
  assert.equal(state.deployment.status, 'deploying');
});

test('invalid production JSON remains unverified and schedules another check', async () => {
  const { service, state } = makeService({
    stateOptions: { deployment: { status: 'deploying', nextRetryAt: new Date('2026-12-11T10:11:11.000Z') } },
    fetchImpl: async () => ({ ok: true, status: 200, json: async () => { throw new SyntaxError('private provider response'); } }),
  });
  await service.processOnce();
  assert.equal(state.deployment.status, 'deploying');
  assert.equal(state.deployment.verificationAttempts, 1);
  assert.match(state.deployment.lastError, /invalid JSON/);
  assert.doesNotMatch(state.deployment.lastError, /private provider response/);
});

test('production verification timeout is handled without false success', async () => {
  const { service, state } = makeService({
    productionTimeoutMs: 5,
    stateOptions: { deployment: { status: 'deploying', nextRetryAt: new Date('2026-12-11T10:11:11.000Z') } },
    fetchImpl: async (_url, { signal }) => new Promise((resolve) => signal.addEventListener('abort', () => resolve(jsonResponse(artifact(4))), { once: true })),
  });
  await service.processOnce();
  assert.equal(state.deployment.status, 'deploying');
  assert.equal(state.deployment.deployedVersion, null);
  assert.match(state.deployment.lastError, /timed out/);
});

test('without a production URL an accepted hook remains unverified and does not loop hooks', async () => {
  let hookCalls = 0;
  const { service, state } = makeService({ config: { vercelProductionUrl: '' }, fetchImpl: async () => { hookCalls += 1; return jsonResponse({}); } });
  await service.processOnce();
  await service.processOnce();
  assert.equal(hookCalls, 1);
  assert.equal(state.deployment.status, 'deploying');
  assert.equal(state.deployment.deployedVersion, null);
  assert.equal(state.deployment.nextRetryAt, null);
});

test('status responses omit lease fields and never include the hook URL', async () => {
  const { service, state } = makeService();
  state.deployment.claimId = 'private-lease';
  state.deployment.claimExpiresAt = new Date();
  const status = await service.getStatus();
  assert.equal(status.publishedVersion, 4);
  assert.equal(status.claimId, undefined);
  assert.equal(status.claimExpiresAt, undefined);
  assert.doesNotMatch(JSON.stringify(status), /hook-secret-value|private-lease/);
});

test('missing production URL is valid configuration but invalid non-HTTPS URL is rejected', () => {
  assert.doesNotThrow(() => makeService({ config: { vercelProductionUrl: '' } }));
  assert.throws(() => makeService({ config: { vercelProductionUrl: 'http://portfolio.example.test' } }), /HTTPS origin/);
});

test('Node dispatcher timer starts once and stops cleanly', () => {
  const timer = { unrefCalls: 0, unref() { this.unrefCalls += 1; } };
  let intervalCalls = 0;
  const cleared = [];
  const { service } = makeService({
    fetchImpl: async () => jsonResponse({}),
    setIntervalImpl: () => { intervalCalls += 1; return timer; },
    clearIntervalImpl: (value) => cleared.push(value),
  });
  service.start();
  service.start();
  assert.equal(intervalCalls, 1);
  assert.equal(timer.unrefCalls, 1);
  service.stop();
  service.stop();
  assert.deepEqual(cleared, [timer]);
});

test('the Cloudflare Worker entrypoint never starts the Node dispatcher', async () => {
  const worker = await readFile(new URL('../src/worker.js', import.meta.url), 'utf8');
  const nodeServer = await readFile(new URL('../src/server.js', import.meta.url), 'utf8');
  assert.doesNotMatch(worker, /deploymentService\.start\(/);
  assert.match(nodeServer, /deploymentService\.start\(\)/);
});
