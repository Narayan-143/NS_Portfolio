import test from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { assertRuntimeConfig } from '../src/config/env.js';
import { connectDatabase } from '../src/config/database.js';
import { errorHandler } from '../src/middleware/errorHandler.js';
import { ApiError } from '../src/utils/http.js';

const config = {
  nodeEnv: 'test', isProduction: false, port: 4000, mongoUri: '',
  sessionSecret: 'test-session-secret-that-is-long-enough-123456',
  adminEmail: 'admin@example.com', frontendOrigins: ['http://localhost:3000'], sessionTtlHours: 8,
};
const passwordHash = await bcrypt.hash('correct-horse-battery', 4);

function makeModels() {
  const user = {
    _id: 'admin-1', loginIdentifier: 'admin@example.com', passwordHash,
    isActive: true, failedLoginCount: 0, save: async () => {},
  };
  const sessions = [];
  const snapshots = [];
  const state = {
    _id: 'state-1', key: 'portfolio', currentVersion: 0,
    activeDraftSnapshotId: null, activePublishedSnapshotId: null,
  };
  const matches = (doc, query) => Object.entries(query).every(([key, value]) => {
    if (key === '$or') return value.some((branch) => matches(doc, branch));
    if (value && typeof value === 'object' && !(value instanceof Date)) {
      return Object.entries(value).every(([operator, expected]) => {
        if (operator === '$in') return expected.some((item) => String(doc[key]) === String(item));
        if (operator === '$gt') return doc[key] > expected;
        if (operator === '$lt') return doc[key] < expected;
        if (operator === '$exists') return expected ? key in doc : !(key in doc);
        if (operator === '$lte') return doc[key] <= expected;
        if (operator === '$ne') return String(doc[key]) !== String(expected);
        return false;
      });
    }
    if (key === 'expiresAt') return doc.expiresAt > value.$gt;
    return String(doc[key]) === String(value);
  });
  const queryResult = (resolve) => ({
    sort() { return this; }, select() { return this; }, populate() { return this; },
    then(onFulfilled, onRejected) { return Promise.resolve().then(resolve).then(onFulfilled, onRejected); },
  });
  const AdminUser = {
    findOne(query) {
      const found = (query._id ? String(query._id) === user._id : query.loginIdentifier?.toLowerCase() === user.loginIdentifier) &&
        (!query.isActive || user.isActive);
      return { select: async () => found ? user : null };
    },
  };
  const AdminSession = {
    create: async (data) => { const session = { ...data, _id: 'session-' + (sessions.length + 1) }; sessions.push(session); return session; },
    findOne: async (query) => sessions.find((session) => matches(session, query)) || null,
    deleteOne: async (query) => {
      const index = sessions.findIndex((session) => matches(session, query));
      if (index >= 0) sessions.splice(index, 1);
    },
  };
  const PortfolioSnapshot = {
    create: async (data) => {
      const createOne = (item) => {
        if (snapshots.some((existing) => existing.version === item.version && existing.status === item.status)) {
          throw Object.assign(new Error('duplicate key for unique { version, status } index'), { code: 11000 });
        }
        const snapshot = { localPortfolioSeededAt: null, localPortfolioSeedVersion: 0, ...item, _id: 'snapshot-' + (snapshots.length + 1), assets: item.assets || {}, createdAt: new Date(), updatedAt: new Date() };
        snapshots.push(snapshot);
        return snapshot;
      };
      return Array.isArray(data) ? data.map(createOne) : createOne(data);
    },
    findOne: (query) => queryResult(() => snapshots.find((snapshot) => matches(snapshot, query)) || null),
    find: (query) => queryResult(() => snapshots.filter((snapshot) => matches(snapshot, query))),
    findById: (id) => queryResult(() => snapshots.find((snapshot) => String(snapshot._id) === String(id)) || null),
    findOneAndUpdate: async (query, update) => {
      const snapshot = snapshots.find((item) => matches(item, query));
      if (!snapshot) return null;
      Object.assign(snapshot, update.$set || {});
      for (const key of Object.keys(update.$unset || {})) delete snapshot[key];
      return snapshot;
    },
    updateOne: async (query, update) => {
      const snapshot = snapshots.find((item) => matches(item, query));
      if (snapshot) { Object.assign(snapshot, update.$set || {}); for (const key of Object.keys(update.$unset || {})) delete snapshot[key]; }
      return { modifiedCount: snapshot ? 1 : 0 };
    },
    deleteOne: async (query) => {
      const index = snapshots.findIndex((snapshot) => matches(snapshot, query));
      if (index >= 0) snapshots.splice(index, 1);
    },
  };
  const PublishingState = {
    ensureSingleton: async () => state,
    findOne: () => queryResult(() => state),
    findOneAndUpdate: async (query, update) => {
      if (!matches(state, query)) return null;
      Object.assign(state, update.$set || {});
      for (const key of Object.keys(update.$unset || {})) delete state[key];
      return state;
    },
    updateOne: async (query, update) => {
      if (!matches(state, query)) return { modifiedCount: 0 };
      Object.assign(state, update.$set || {});
      for (const key of Object.keys(update.$unset || {})) delete state[key];
      return { modifiedCount: 1 };
    },
  };
  return { models: { AdminUser, AdminSession, PortfolioSnapshot, PublishingState }, user, sessions, snapshots, state };
}

async function loginAgent(app) {
  const agent = request.agent(app);
  const response = await agent.post('/api/v1/auth/login').set('Origin', 'http://localhost:3000')
    .send({ loginIdentifier: 'admin@example.com', password: 'correct-horse-battery' });
  return { agent, response, csrfToken: response.body.data?.csrfToken };
}

test('app starts and responds to health without requiring a database connection', async () => {
  const { models } = makeModels();
  const response = await request(createApp({ config, models })).get('/health');
  assert.equal(response.status, 200);
  assert.deepEqual(response.body.data, { status: 'ok' });
});

test('startup configuration and missing database URI fail safely', async () => {
  assert.throws(() => assertRuntimeConfig({ ...config, mongoUri: '' }), /MONGODB_URI/);
  await assert.rejects(connectDatabase(''), /MONGODB_URI is required/);
});

test('login succeeds with HTTP-only session cookie and invalid credentials fail', async () => {
  const { models } = makeModels();
  const app = createApp({ config, models });
  const { response } = await loginAgent(app);
  assert.equal(response.status, 200);
  assert.ok(response.headers['set-cookie'].some((cookie) => cookie.startsWith('portfolio_admin_session=') && /HttpOnly/i.test(cookie)));
  assert.equal(response.body.data.user.loginIdentifier, 'admin@example.com');
  assert.equal(response.body.data.user.passwordHash, undefined);
  const bad = await request(app).post('/api/v1/auth/login').set('Origin', 'http://localhost:3000')
    .send({ loginIdentifier: 'admin@example.com', password: 'incorrect-password' });
  assert.equal(bad.status, 401);
  assert.equal(bad.body.error.code, 'LOGIN_FAILED');
  const invalid = await request(app).post('/api/v1/auth/login').set('Origin', 'http://localhost:3000')
    .send({ loginIdentifier: 'not-an-email', password: 'anything' });
  assert.equal(invalid.status, 400);
  assert.equal(invalid.body.error.code, 'VALIDATION_ERROR');
});

test('production authentication cookies are marked Secure', async () => {
  const { models } = makeModels();
  const productionApp = createApp({ config: { ...config, nodeEnv: 'production', isProduction: true }, models });
  const { response } = await loginAgent(productionApp);
  assert.equal(response.status, 200);
  assert.ok(response.headers['set-cookie'].every((cookie) => /; Secure/i.test(cookie)));
});

test('draft APIs require a session and CSRF protection for updates', async () => {
  const { models } = makeModels();
  const app = createApp({ config, models });
  const denied = await request(app).get('/api/v1/admin/portfolio/draft');
  assert.equal(denied.status, 401);
  const { agent, response, csrfToken } = await loginAgent(app);
  assert.equal(response.status, 200);
  const draft = await agent.get('/api/v1/admin/portfolio/draft');
  assert.equal(draft.status, 200);
  assert.equal(draft.body.data.snapshot.status, 'draft');
  const noCsrf = await agent.put('/api/v1/admin/portfolio/draft').set('Origin', 'http://localhost:3000')
    .send({ content: { personalInfo: { name: 'Changed' } } });
  assert.equal(noCsrf.status, 403);
  const updated = await agent.put('/api/v1/admin/portfolio/draft').set('Origin', 'http://localhost:3000')
    .set('X-CSRF-Token', csrfToken).send({ content: { personalInfo: { name: 'Changed' } }, changeNote: 'Edit' });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.data.snapshot.content.personalInfo.name, 'Changed');
});

test('previewed unpublished draft discards to the imported baseline without violating snapshot uniqueness', async () => {
  const { models, snapshots, state } = makeModels();
  const app = createApp({ config, models });
  const { agent, csrfToken } = await loginAgent(app);
  const original = await agent.get('/api/v1/admin/portfolio/draft');
  const originalId = original.body.data.snapshot._id;
  await agent.put('/api/v1/admin/portfolio/draft').set('Origin', 'http://localhost:3000').set('X-CSRF-Token', csrfToken)
    .send({ content: { personalInfo: { name: 'Unpublished edit' } } });
  const preview = await agent.get('/api/v1/admin/portfolio/preview');
  assert.equal(preview.status, 200);
  assert.equal(preview.body.data.preview.content.personalInfo.name, 'Unpublished edit');
  const baseline = {
    content: { personalInfo: { name: 'Imported baseline', role: 'Original role' }, projectsData: [{ id: 'imported', title: 'Project', description: 'Baseline project' }] },
    assets: { portrait: { localPath: '/narayan-portrait.png' } }, seedVersion: 2,
  };
  const noCsrf = await agent.post('/api/v1/admin/portfolio/draft/discard').set('Origin', 'http://localhost:3000').send(baseline);
  assert.equal(noCsrf.status, 403);
  const discarded = await agent.post('/api/v1/admin/portfolio/draft/discard').set('Origin', 'http://localhost:3000')
    .set('X-CSRF-Token', csrfToken).send(baseline);
  assert.equal(discarded.status, 200);
  assert.equal(discarded.body.data.snapshot.content.personalInfo.name, 'Imported baseline');
  assert.equal(discarded.body.data.snapshot.content.personalInfo.role, 'Original role');
  assert.equal(discarded.body.data.snapshot._id, originalId);
  assert.equal(state.activeDraftSnapshotId, originalId);
  assert.equal(snapshots.length, 1);
});

test('media uploads require an admin session and CSRF token', async () => {
  const { models } = makeModels();
  const mediaService = { upload: async (kind, file) => ({ provider: 'cloudinary', assetId: `${kind}-server-id`, secureUrl: 'https://media.example/uploaded.png', resourceType: 'image', format: 'png', bytes: file.size }) };
  const app = createApp({ config, models, mediaService });
  const png = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const unauthorized = await request(app).post('/api/v1/admin/portfolio/media/portrait').set('Origin', 'http://localhost:3000').attach('file', png, { filename: 'portrait.png', contentType: 'image/png' });
  assert.equal(unauthorized.status, 401);
  const { agent, csrfToken } = await loginAgent(app);
  const noCsrf = await agent.post('/api/v1/admin/portfolio/media/portrait').set('Origin', 'http://localhost:3000')
    .attach('file', png, { filename: 'portrait.png', contentType: 'image/png' });
  assert.equal(noCsrf.status, 403);
  const uploaded = await agent.post('/api/v1/admin/portfolio/media/portrait').set('Origin', 'http://localhost:3000')
    .set('X-CSRF-Token', csrfToken).attach('file', png, { filename: 'portrait.png', contentType: 'image/png' });
  assert.equal(uploaded.status, 201);
  assert.equal(uploaded.body.data.asset.assetId, 'portrait-server-id');
  assert.equal(uploaded.body.data.asset.secureUrl, 'https://media.example/uploaded.png');
});

test('missing Cloudinary credentials do not prevent startup and produce a clear upload error', async () => {
  const { models } = makeModels();
  const app = createApp({ config, models });
  assert.equal((await request(app).get('/health')).status, 200);
  const { agent, csrfToken } = await loginAgent(app);
  const pdf = Buffer.from('%PDF-1.7 test file');
  const response = await agent.post('/api/v1/admin/portfolio/media/resume').set('Origin', 'http://localhost:3000')
    .set('X-CSRF-Token', csrfToken).attach('file', pdf, { filename: 'resume.pdf', contentType: 'application/pdf' });
  assert.equal(response.status, 503);
  assert.equal(response.body.error.code, 'CLOUDINARY_NOT_CONFIGURED');
  assert.match(response.body.error.message, /CLOUDINARY_CLOUD_NAME/);
});

test('public API returns published content only and draft changes do not affect it', async () => {
  const { models, snapshots, state } = makeModels();
  const heroImage = { provider: 'cloudinary', secureUrl: 'https://media.example/hero.png', resourceType: 'image' };
  const publishedResume = { provider: 'external', secureUrl: 'https://files.example/published.pdf', resourceType: 'document', localPath: '' };
  const published = { _id: 'published-1', status: 'published', version: 1, content: { personalInfo: { name: 'Live', resumeSource: 'external', resumeUrl: publishedResume.secureUrl } }, assets: { portrait: heroImage, resume: publishedResume }, publishedAt: new Date() };
  snapshots.push(published);
  state.activePublishedSnapshotId = published._id;
  const app = createApp({ config, models });
  const { agent, csrfToken } = await loginAgent(app);
  const update = await agent.put('/api/v1/admin/portfolio/draft').set('Origin', 'http://localhost:3000')
    .set('X-CSRF-Token', csrfToken).send({
      content: { personalInfo: { name: 'Draft only', resumeSource: 'external', resumeUrl: 'https://files.example/draft.pdf' } },
      assets: { resume: { ...publishedResume, secureUrl: 'https://files.example/draft.pdf' } },
    });
  assert.equal(update.status, 200);
  const previewResponse = await agent.get('/api/v1/admin/portfolio/preview');
  assert.equal(previewResponse.status, 200);
  assert.equal(previewResponse.body.data.preview.content.personalInfo.resumeUrl, 'https://files.example/draft.pdf');
  assert.equal(previewResponse.body.data.preview.assets.resume.secureUrl, 'https://files.example/draft.pdf');
  const publicResponse = await request(app).get('/api/v1/public/portfolio');
  assert.equal(publicResponse.status, 200);
  assert.equal(publicResponse.body.data.snapshot.content.personalInfo.name, 'Live');
  assert.equal(publicResponse.body.data.snapshot.assets.portrait.secureUrl, heroImage.secureUrl);
  assert.equal(publicResponse.body.data.snapshot.content.personalInfo.resumeUrl, publishedResume.secureUrl);
  assert.equal(publicResponse.body.data.snapshot.assets.resume.secureUrl, publishedResume.secureUrl);
  assert.deepEqual(Object.keys(publicResponse.body.data.snapshot).sort(), ['assets', 'content', 'publishedAt', 'version']);
  assert.equal(publicResponse.body.data.snapshot.status, undefined);
  assert.equal(publicResponse.body.data.snapshot.changeNote, undefined);
  assert.equal(publicResponse.headers['cache-control'], 'no-store');
});

test('public API returns 404 when no published snapshot exists', async () => {
  const { models } = makeModels();
  const response = await request(createApp({ config, models })).get('/api/v1/public/portfolio');
  assert.equal(response.status, 404);
  assert.equal(response.body.error.code, 'PUBLISHED_PORTFOLIO_NOT_FOUND');
});

test('preview, comparison, versions, publishing and rollback are administrator-only and writes require CSRF', async () => {
  const { models } = makeModels();
  const app = createApp({ config, models });
  for (const path of ['/api/v1/admin/portfolio/preview', '/api/v1/admin/portfolio/compare', '/api/v1/admin/portfolio/versions']) {
    assert.equal((await request(app).get(path)).status, 401);
  }
  assert.ok([401, 403].includes((await request(app).post('/api/v1/admin/portfolio/publish')).status));
  assert.ok([401, 403].includes((await request(app).post('/api/v1/admin/portfolio/versions/1/rollback')).status));
  const { agent, csrfToken } = await loginAgent(app);
  assert.equal((await agent.get('/api/v1/admin/portfolio/preview')).status, 200);
  assert.equal((await agent.get('/api/v1/admin/portfolio/versions')).body.data.versions.length, 0);
  const noCsrf = await agent.post('/api/v1/admin/portfolio/publish').set('Origin', 'http://localhost:3000').send({});
  assert.equal(noCsrf.status, 403);
  const invalid = await agent.post('/api/v1/admin/portfolio/publish').set('Origin', 'http://localhost:3000')
    .set('X-CSRF-Token', csrfToken).send({});
  assert.equal(invalid.status, 400);
  assert.equal(invalid.body.error.code, 'PUBLISH_VALIDATION_ERROR');
  assert.ok(invalid.body.error.details.some((issue) => issue.path.join('.') === 'personalInfo.name'));
  assert.ok(invalid.body.error.details.every((issue) => !Object.hasOwn(issue, 'input')));
});

test('deployment status and retry stay behind admin authentication and retry requires CSRF', async () => {
  const { models } = makeModels();
  let retryCalls = 0;
  const deploymentService = {
    getStatus: async () => ({ publishedVersion: 3, status: 'failed', attempts: 5, lastError: 'Hook request failed.', deployedVersion: 2 }),
    retryCurrent: async () => { retryCalls += 1; return { publishedVersion: 3, status: 'pending', attempts: 0 }; },
  };
  const app = createApp({ config, models, deploymentService });
  assert.equal((await request(app).get('/api/v1/admin/portfolio/deployment')).status, 401);
  assert.equal((await request(app).post('/api/v1/admin/portfolio/deployment/retry').set('Origin', 'http://localhost:3000')).status, 401);
  const { agent, csrfToken } = await loginAgent(app);
  const status = await agent.get('/api/v1/admin/portfolio/deployment');
  assert.equal(status.status, 200);
  assert.equal(status.body.data.deployment.status, 'failed');
  assert.equal(status.body.data.deployment.claimId, undefined);
  assert.equal((await request(app).post('/api/v1/public/portfolio/deployment/retry').set('Origin', 'http://localhost:3000')).status, 404);

  const noCsrf = await agent.post('/api/v1/admin/portfolio/deployment/retry').set('Origin', 'http://localhost:3000').send({});
  assert.equal(noCsrf.status, 403);
  assert.equal(retryCalls, 0);
  const retry = await agent.post('/api/v1/admin/portfolio/deployment/retry').set('Origin', 'http://localhost:3000')
    .set('X-CSRF-Token', csrfToken).send({});
  assert.equal(retry.status, 200);
  assert.equal(retry.body.data.deployment.status, 'pending');
  assert.equal(retryCalls, 1);
});

test('app construction never starts the Node deployment dispatcher', () => {
  const { models } = makeModels();
  let startCalls = 0;
  const deploymentService = { start: () => { startCalls += 1; }, stop() {}, getStatus: async () => ({}), retryCurrent: async () => ({}) };
  createApp({ config, models, deploymentService });
  assert.equal(startCalls, 0);
});

test('authenticated content comparison returns a draft and an explicit first-publication baseline', async () => {
  const { models } = makeModels();
  const app = createApp({ config, models });
  const { agent } = await loginAgent(app);
  const response = await agent.get('/api/v1/admin/portfolio/compare');
  assert.equal(response.status, 200);
  assert.equal(response.body.data.previousPublished, null);
  assert.equal(response.body.data.currentDraft.version, 0);
  assert.ok(response.body.data.currentDraft.content);
});

test('production error handler returns sanitized publish validation details', () => {
  const req = { app: { locals: { config: { isProduction: true } } } };
  const res = {
    headersSent: false,
    status(status) { this.statusCode = status; return this; },
    json(body) { this.body = body; return this; },
  };
  const details = [{ path: ['personalInfo', 'name'], code: 'custom', message: 'A full name is required before publishing.' }];
  errorHandler(new ApiError(400, 'PUBLISH_VALIDATION_ERROR', 'Draft content is not ready to publish.', details), req, res, () => {});
  assert.equal(res.statusCode, 400);
  assert.deepEqual(res.body.error.details, details);
});

test('version parameters are validated and version history cannot be edited through HTTP', async () => {
  const { models } = makeModels();
  const app = createApp({ config, models });
  const { agent, csrfToken } = await loginAgent(app);
  assert.equal((await agent.get('/api/v1/admin/portfolio/versions/not-a-number')).status, 400);
  const response = await agent.put('/api/v1/admin/portfolio/versions/1').set('Origin', 'http://localhost:3000')
    .set('X-CSRF-Token', csrfToken).send({ content: { personalInfo: { name: 'Changed' } } });
  assert.equal(response.status, 404);
});

test('draft initialization endpoint safely fills an empty draft once and returns the resulting snapshot', async () => {
  const { models } = makeModels();
  const app = createApp({ config, models });
  const { agent, csrfToken } = await loginAgent(app);
  const draft = await agent.get('/api/v1/admin/portfolio/draft');
  assert.equal(draft.status, 200);
  const content = {
    personalInfo: { name: 'Portfolio Owner', role: 'Engineer' },
    about: { paragraphs: ['About text'] }, navLinks: [{ name: 'Projects', href: '#projects' }],
    heroTechnologyCards: [], keyTraits: [], techStackHighlights: [], projectsData: [], skillsData: [],
    experienceData: [], educationData: [], certificationsData: [], contact: {}, footer: {},
    availability: '', otherContent: {},
  };
  const initialized = await agent.post('/api/v1/admin/portfolio/draft/initialize')
    .set('Origin', 'http://localhost:3000').set('X-CSRF-Token', csrfToken)
    .send({ content, assets: { portrait: { provider: 'local', resourceType: 'image', localPath: '/portrait.png' } } });
  assert.equal(initialized.status, 200);
  assert.equal(initialized.body.data.initialized, true);
  assert.equal(initialized.body.data.snapshot.content.personalInfo.role, 'Engineer');
  assert.equal(initialized.body.data.snapshot.content.projectsData.length, 0);
  assert.ok(initialized.body.data.snapshot.localPortfolioSeededAt);
  assert.equal(initialized.body.data.snapshot.localPortfolioSeedVersion, 1);
  const second = await agent.post('/api/v1/admin/portfolio/draft/initialize')
    .set('Origin', 'http://localhost:3000').set('X-CSRF-Token', csrfToken)
    .send({ content: { ...content, personalInfo: { name: 'Do not replace' } }, assets: {} });
  assert.equal(second.status, 200);
  assert.equal(second.body.data.initialized, false);
  assert.equal(second.body.data.snapshot.content.personalInfo.name, 'Portfolio Owner');
});

test('draft payload validation and unknown-route errors use standard response format', async () => {
  const { models } = makeModels();
  const app = createApp({ config, models });
  const { agent, csrfToken } = await loginAgent(app);
  const invalid = await agent.put('/api/v1/admin/portfolio/draft').set('Origin', 'http://localhost:3000')
    .set('X-CSRF-Token', csrfToken).send({ content: { projectsData: 'not-an-array' } });
  assert.equal(invalid.status, 400);
  assert.equal(invalid.body.error.code, 'VALIDATION_ERROR');
  const missing = await request(app).get('/api/v1/no-such-endpoint');
  assert.equal(missing.status, 404);
  assert.equal(missing.body.success, false);
});

test('logout expires the cookie and invalidates the session', async () => {
  const { models, sessions } = makeModels();
  const app = createApp({ config, models });
  const { agent, csrfToken } = await loginAgent(app);
  assert.equal(sessions.length, 1);
  const response = await agent.post('/api/v1/auth/logout').set('Origin', 'http://localhost:3000')
    .set('X-CSRF-Token', csrfToken);
  assert.equal(response.status, 200);
  assert.equal(sessions.length, 0);
  const after = await agent.get('/api/v1/auth/me');
  assert.equal(after.status, 401);
});
