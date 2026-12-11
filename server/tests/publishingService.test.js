import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { createPortfolioService, buildPortfolioComparison } from '../src/services/portfolioService.js';
import PortfolioSnapshotModel from '../src/models/PortfolioSnapshot.js';
import PublishingStateModel from '../src/models/PublishingState.js';

test('snapshot schema reflects Atlas unique version and status index', () => {
  assert.ok(PortfolioSnapshotModel.schema.indexes().some(([keys, options]) =>
    keys.version === 1 && keys.status === 1 && options.unique === true));
});

test('deployment metadata is stored on PublishingState and does not alter historical snapshot fields', () => {
  const deployment = PublishingStateModel.schema.path('deployment').schema;
  assert.ok(deployment.path('publishedVersion'));
  assert.deepEqual(deployment.path('status').enumValues, ['pending', 'deploying', 'deployed', 'failed', 'not_configured']);
  assert.equal(PortfolioSnapshotModel.schema.path('deployment'), undefined);
});

function memoryModels({ deploymentConfigured = false, transactionsSupported = false } = {}) {
  const snapshots = [];
  const state = { _id: 'state', key: 'portfolio', currentVersion: 0, activeDraftSnapshotId: null, activePublishedSnapshotId: null };
  const stateUpdates = [];
  let nextId = 0;
  const valueAt = (doc, path) => path.split('.').reduce((value, part) => value?.[part], doc);
  const matches = (doc, query) => Object.entries(query || {}).every(([key, expected]) => {
    if (key === '$or') return expected.some((branch) => matches(doc, branch));
    const actual = valueAt(doc, key);
    if (expected?._bsontype === 'ObjectId') return String(actual) === String(expected);
    if (expected && typeof expected === 'object' && !(expected instanceof Date)) return Object.entries(expected).every(([operator, value]) => {
      if (operator === '$in') return value.some((item) => String(actual) === String(item));
      if (operator === '$gt') return actual > value;
      if (operator === '$lt') return actual < value;
      if (operator === '$lte') return actual <= value;
      if (operator === '$exists') return value ? actual !== undefined : actual === undefined;
      if (operator === '$ne') return String(actual) !== String(value);
      return false;
    });
    if (expected === null) return actual == null;
    return String(actual) === String(expected);
  });
  const query = (resolve) => ({
    select() { return this; }, sort() { return this; }, populate() { return this; }, session() { return this; },
    then(resolveThen, reject) { return Promise.resolve().then(resolve).then(resolveThen, reject); },
  });
  const setAt = (doc, path, value) => {
    const pieces = path.split('.');
    const last = pieces.pop();
    const target = pieces.reduce((current, part) => current[part] ||= {}, doc);
    target[last] = structuredClone(value);
  };
  const apply = (doc, update) => {
    for (const [key, value] of Object.entries(update.$set || {})) setAt(doc, key, value);
    for (const [key, value] of Object.entries(update.$inc || {})) setAt(doc, key, (valueAt(doc, key) || 0) + value);
    for (const key of Object.keys(update.$unset || {})) {
      const pieces = key.split('.');
      const last = pieces.pop();
      const target = pieces.reduce((current, part) => current?.[part], doc);
      if (target) delete target[last];
    }
  };
  const PortfolioSnapshot = {
    create: async (rows) => {
      const add = (row) => {
        if (snapshots.some((item) => item.version === row.version && item.status === row.status)) {
          throw Object.assign(new Error('duplicate key for unique { version, status } index'), { code: 11000 });
        }
        const item = { localPortfolioSeededAt: null, localPortfolioSeedVersion: 0, ...structuredClone(row), _id: `snap-${++nextId}`, createdAt: new Date(), updatedAt: new Date() };
        snapshots.push(item);
        return item;
      };
      return Array.isArray(rows) ? rows.map(add) : add(rows);
    },
    findOne: (filter) => query(() => snapshots.find((item) => matches(item, filter)) || null),
    findById: (id) => query(() => snapshots.find((item) => String(item._id) === String(id)) || null),
    find: (filter) => query(() => snapshots.filter((item) => matches(item, filter))),
    findOneAndUpdate: async (filter, update) => { const item = snapshots.find((row) => matches(row, filter)); if (item) apply(item, update); return item || null; },
    updateOne: async (filter, update) => { const item = snapshots.find((row) => matches(row, filter)); if (item) apply(item, update); return { modifiedCount: Number(Boolean(item)) }; },
    updateMany: async (filter, update) => { const items = snapshots.filter((row) => matches(row, filter)); items.forEach((item) => apply(item, update)); return { modifiedCount: items.length }; },
    deleteOne: async (filter) => { const index = snapshots.findIndex((row) => matches(row, filter)); if (index >= 0) snapshots.splice(index, 1); return { deletedCount: Number(index >= 0) }; },
    deleteMany: async (filter) => { let deletedCount = 0; for (let i = snapshots.length - 1; i >= 0; i -= 1) if (matches(snapshots[i], filter)) { snapshots.splice(i, 1); deletedCount += 1; } return { deletedCount }; },
  };
  const PublishingState = {
    ensureSingleton: async () => state,
    findOne: () => query(() => state),
    findOneAndUpdate: async (filter, update, options) => { stateUpdates.push({ filter, update: structuredClone(update), options }); if (!matches(state, filter)) return null; apply(state, update); return state; },
    updateOne: async (filter, update) => { if (!matches(state, filter)) return { modifiedCount: 0 }; apply(state, update); return { modifiedCount: 1 }; },
  };
  const mongooseClient = transactionsSupported
    ? { startSession: async () => ({ withTransaction: async (work) => work(), endSession: async () => {} }) }
    : { startSession: async () => { throw Object.assign(new Error('Transactions are not supported by this deployment'), { code: 20 }); } };
  return { snapshots, state, stateUpdates, service: createPortfolioService({ PortfolioSnapshot, PublishingState, mongooseClient, deploymentConfigured }) };
}

const validContent = (name = 'Narayan Sahu') => ({
  personalInfo: { name }, about: { paragraphs: ['About text'] }, navLinks: [], heroTechnologyCards: [],
  keyTraits: [], techStackHighlights: [], projectsData: [], skillsData: [], experienceData: [],
  educationData: [], certificationsData: [], contact: {}, footer: {}, otherContent: {},
});

test('publishing creates immutable version history, next draft, and monotonic versions', async () => {
  const { service, snapshots, state } = memoryModels();
  let draft = await service.getOrCreateDraft('admin');
  assert.equal(draft.status, 'draft');
  draft = await service.updateDraft('admin', { content: validContent(), changeNote: 'First draft' });
  const first = await service.publishDraft('admin', 'Initial release');
  assert.equal(first.publishedSnapshot.version, 1);
  assert.equal(state.currentVersion, 1);
  assert.equal(snapshots.find((item) => item._id === first.publishedSnapshot.id).content.personalInfo.name, 'Narayan Sahu');
  assert.equal((await service.getOrCreateDraft('admin')).content.personalInfo.name, 'Narayan Sahu');
  await service.updateDraft('admin', { content: validContent('Narayan'), changeNote: 'Second draft' });
  const second = await service.publishDraft('admin', 'Profile update');
  assert.equal(second.publishedSnapshot.version, 2);
  assert.equal((await service.getVersion(1)).status, 'archived');
  assert.equal((await service.getVersion(1)).content.personalInfo.name, 'Narayan Sahu');
  assert.equal((await service.listVersions()).versions.length, 2);
});

test('configured manual publish stores a pending deployment intent with the active pointer update', async () => {
  const { service, state, stateUpdates } = memoryModels({ deploymentConfigured: true });
  await service.getOrCreateDraft('admin');
  await service.updateDraft('admin', { content: validContent() });
  const result = await service.publishDraft('admin');
  assert.equal(state.deployment.publishedVersion, result.publishedSnapshot.version);
  assert.equal(state.deployment.status, 'pending');
  assert.equal(result.publicationCommitted, true);
  assert.equal(result.deployment.status, 'pending');
  const authoritySwitch = stateUpdates.find(({ update }) => update.$set?.activePublishedSnapshotId);
  assert.equal(authoritySwitch.update.$set.deployment.publishedVersion, authoritySwitch.update.$set.currentVersion);
  assert.equal(authoritySwitch.options?.session, undefined);
});

test('transaction path writes the intent in the same state update and Mongo session as the active pointer', async () => {
  const { service, stateUpdates, state } = memoryModels({ deploymentConfigured: true, transactionsSupported: true });
  await service.getOrCreateDraft('admin');
  await service.updateDraft('admin', { content: validContent() });
  await service.publishDraft('admin');
  const pointerCommit = stateUpdates.find(({ update }) => update.$set?.activePublishedSnapshotId);
  assert.ok(pointerCommit?.options?.session);
  assert.equal(pointerCommit.update.$set.currentVersion, 1);
  assert.equal(pointerCommit.update.$set.deployment.publishedVersion, 1);
  assert.equal(pointerCommit.update.$set.deployment.status, 'pending');
  assert.equal(state.deployment.status, 'pending');
});

test('draft editing and discard do not create deployment intents', async () => {
  const { service, state } = memoryModels({ deploymentConfigured: true });
  await service.getOrCreateDraft('admin');
  await service.updateDraft('admin', { content: validContent('Draft only') });
  await service.discardDraft('admin', { content: validContent('Imported baseline'), assets: {} });
  assert.equal(state.currentVersion, 0);
  assert.equal(state.activePublishedSnapshotId, null);
  assert.equal(state.deployment, undefined);
});

test('Hero portrait asset is saved in the draft, previewed, and copied to the published snapshot', async () => {
  const { service } = memoryModels();
  const image = {
    provider: 'cloudinary', assetId: 'portfolio/profile/portrait-test',
    secureUrl: 'https://res.cloudinary.com/example/image/upload/portrait-test.png',
    resourceType: 'image', format: 'png', bytes: 1234,
  };
  await service.getOrCreateDraft('admin');
  await service.updateDraft('admin', { content: validContent(), assets: { portrait: image } });

  const preview = await service.getDraftPreview('admin');
  assert.equal(preview.assets.portrait.secureUrl, image.secureUrl);

  await service.publishDraft('admin');
  assert.equal((await service.getPublished()).assets.portrait.secureUrl, image.secureUrl);
});

test('resume configuration stays draft-only until publication and each publish exposes the latest URL', async () => {
  const { service } = memoryModels();
  await service.getOrCreateDraft('admin');
  const setResume = (url) => ({
    content: { ...validContent(), personalInfo: { ...validContent().personalInfo, resumeSource: 'external', resumeUrl: url } },
    assets: { resume: { provider: 'external', secureUrl: url, resourceType: 'document', localPath: '' } },
  });

  await service.updateDraft('admin', setResume('https://files.example/draft-v1.pdf'));
  assert.equal((await service.getDraftPreview('admin')).content.personalInfo.resumeUrl, 'https://files.example/draft-v1.pdf');
  assert.equal(await service.getPublished(), null);
  await service.publishDraft('admin');
  assert.equal((await service.getPublished()).assets.resume.secureUrl, 'https://files.example/draft-v1.pdf');

  await service.updateDraft('admin', setResume('https://files.example/draft-v2.pdf'));
  assert.equal((await service.getPublished()).assets.resume.secureUrl, 'https://files.example/draft-v1.pdf');
  await service.publishDraft('admin');
  const latest = await service.getPublished();
  assert.equal(latest.version, 2);
  assert.equal(latest.content.personalInfo.resumeUrl, 'https://files.example/draft-v2.pdf');
  assert.equal(latest.assets.resume.secureUrl, 'https://files.example/draft-v2.pdf');
});

test('publishing serializes Mongoose assets and nested content subdocuments before validation', async () => {
  const { service, snapshots, state } = memoryModels();
  const projectSchema = new mongoose.Schema({ id: String, title: String, description: String, features: [String] }, { minimize: false });
  const ProjectFixture = mongoose.model('PortfolioPublishNestedProjectFixture', projectSchema);
  const project = new ProjectFixture({ id: 'nested-project', title: 'Nested project', description: 'Plain after publish', features: ['One feature'] });
  const mongooseDraft = new PortfolioSnapshotModel({
    status: 'draft', version: 0,
    content: { ...validContent('Mongoose profile'), projectsData: [project] },
    assets: {
      portrait: { provider: 'cloudinary', secureUrl: 'https://media.example/portrait.png', resourceType: 'image' },
      resume: { provider: 'cloudinary', secureUrl: 'https://media.example/resume.pdf', resourceType: 'document' },
    },
  });
  snapshots.push(mongooseDraft);
  state.activeDraftSnapshotId = mongooseDraft._id;

  const result = await service.publishDraft('admin');
  const published = await service.getPublished();
  assert.equal(result.publishedSnapshot.version, 1);
  assert.equal(published.assets.portrait.secureUrl, 'https://media.example/portrait.png');
  assert.equal(published.assets.resume.secureUrl, 'https://media.example/resume.pdf');
  assert.equal(published.content.projectsData[0].features[0], 'One feature');
  const serialized = JSON.stringify(published);
  for (const internalKey of ['$__parent', '"$__"', '"$isNew"', '"_doc"', '"schema"']) {
    assert.equal(serialized.includes(internalKey), false);
  }
});

test('draft comparison returns the current draft and explicitly has no previous publication on first release', async () => {
  const { service } = memoryModels();
  await service.getOrCreateDraft('admin');
  await service.updateDraft('admin', { content: validContent('Draft profile') });
  const comparison = await service.compareDraft('admin');
  assert.equal(comparison.previousPublished, null);
  assert.equal(comparison.currentDraft.content.personalInfo.name, 'Draft profile');
  assert.equal(comparison.publishedVersion, 0);
});

test('draft comparison returns prior published fields and current draft fields after publication', async () => {
  const { service } = memoryModels();
  await service.getOrCreateDraft('admin');
  await service.updateDraft('admin', { content: validContent('Published profile') });
  await service.publishDraft('admin');
  await service.updateDraft('admin', { content: validContent('Draft profile') });
  const comparison = await service.compareDraft('admin');
  assert.equal(comparison.previousPublished.version, 1);
  assert.equal(comparison.previousPublished.content.personalInfo.name, 'Published profile');
  assert.equal(comparison.currentDraft.version, 1);
  assert.equal(comparison.currentDraft.content.personalInfo.name, 'Draft profile');
});

test('selected version comparison includes only the selected historical snapshot and current draft data', async () => {
  const { service } = memoryModels();
  await service.getOrCreateDraft('admin');
  await service.updateDraft('admin', { content: validContent('Version One') });
  await service.publishDraft('admin');
  await service.updateDraft('admin', { content: validContent('Draft Now') });
  const comparison = await service.compareVersion(1, 'admin');
  assert.equal(comparison.previousSnapshot.version, 1);
  assert.equal(comparison.previousSnapshot.content.personalInfo.name, 'Version One');
  assert.equal(comparison.currentDraft.content.personalInfo.name, 'Draft Now');
});

test('invalid publication leaves the saved draft and current publication unchanged', async () => {
  const { service, state } = memoryModels({ deploymentConfigured: true });
  await service.getOrCreateDraft('admin');
  const saved = await service.updateDraft('admin', { content: { personalInfo: { name: '' } } });
  await assert.rejects(service.publishDraft('admin'), (error) => {
    assert.equal(error.code, 'PUBLISH_VALIDATION_ERROR');
    assert.ok(error.details.some((issue) => issue.path.join('.') === 'personalInfo.name'));
    assert.ok(error.details.every((issue) => !Object.hasOwn(issue, 'input')));
    return true;
  });
  assert.equal(state.currentVersion, 0);
  assert.equal(state.deployment, undefined);
  assert.equal((await service.getOrCreateDraft('admin'))._id, saved._id);
});

test('rollback creates a new version and discard restores current published content', async () => {
  const { service, snapshots, state } = memoryModels({ deploymentConfigured: true });
  await service.getOrCreateDraft('admin');
  await service.updateDraft('admin', { content: validContent('Version One') });
  await service.publishDraft('admin');
  await service.updateDraft('admin', { content: validContent('Version Two') });
  await service.publishDraft('admin');
  const rollback = await service.rollbackToVersion('admin', 1);
  assert.equal(rollback.publishedSnapshot.version, 3);
  assert.equal(state.currentVersion, 3);
  assert.equal(state.deployment.publishedVersion, 3);
  assert.equal(state.deployment.status, 'pending');
  assert.equal((await service.getPublished()).content.personalInfo.name, 'Version One');
  await service.updateDraft('admin', { content: validContent('Unsaved edits') });
  const activeDraftId = state.activeDraftSnapshotId;
  const historyBeforeDiscard = snapshots.filter((item) => ['published', 'archived'].includes(item.status)).map((item) => structuredClone(item));
  const discarded = await service.discardDraft('admin');
  assert.equal(discarded.content.personalInfo.name, 'Version One');
  assert.equal(state.activePublishedSnapshotId, rollback.publishedSnapshot.id);
  assert.equal(state.activeDraftSnapshotId, activeDraftId);
  assert.equal(discarded._id, activeDraftId);
  assert.deepEqual(snapshots.filter((item) => ['published', 'archived'].includes(item.status)), historyBeforeDiscard);
});

test('discard restores the imported initial portfolio in place when nothing has been published', async () => {
  const { service, snapshots, state } = memoryModels();
  const initial = {
    ...validContent('Imported Name'),
    personalInfo: { name: 'Imported Name', role: 'Original role', socialLinks: { github: 'https://github.com/original' } },
    projectsData: [{ id: 'imported-project', title: 'Imported project', description: 'Preserved baseline' }],
  };
  const draft = await service.getOrCreateDraft('admin');
  await service.updateDraft('admin', { content: { ...initial, personalInfo: { ...initial.personalInfo, role: 'Unpublished role' } } });
  const discarded = await service.discardDraft('admin', { content: initial, assets: { portrait: { localPath: '/portrait.png' } }, seedVersion: 2 });
  assert.equal(discarded._id, draft._id);
  assert.equal(discarded.content.personalInfo.role, 'Original role');
  assert.deepEqual(discarded.content.projectsData, initial.projectsData);
  assert.equal(discarded.assets.portrait.localPath, '/portrait.png');
  assert.equal(discarded.localPortfolioSeedVersion, 2);
  assert.equal(state.currentVersion, 0);
  assert.equal(state.activePublishedSnapshotId, null);
  assert.equal(state.activeDraftSnapshotId, draft._id);
  assert.equal(snapshots.length, 1);
});

test('comparison reports changes by stable record ID', () => {
  const result = buildPortfolioComparison(
    { projectsData: [{ id: 'keep', title: 'Changed' }, { id: 'new', title: 'Added' }] },
    { projectsData: [{ id: 'keep', title: 'Old' }, { id: 'gone', title: 'Removed' }] },
  );
  assert.deepEqual(result.totals, { added: 1, removed: 1, modified: 1 });
  assert.equal(result.details[0].modified[0].id, 'keep');
  const assetChange = buildPortfolioComparison({}, {}, { resume: { localPath: '/new.pdf' } }, { resume: { localPath: '/old.pdf' } });
  assert.equal(assetChange.summary['Media assets'].modified, 1);
});

test('local portfolio initialization fills empty sections, preserves saved fields, and is idempotent', async () => {
  const { service, state } = memoryModels();
  await service.getOrCreateDraft('admin');
  await service.updateDraft('admin', { content: {
    personalInfo: { name: 'Saved Name', role: 'Saved role', socialLinks: { github: 'https://github.com/saved' } },
    projectsData: [], skillsData: [], experienceData: [], educationData: [], certificationsData: [],
  }, changeNote: 'Updated profile details' });
  const payload = {
    content: { personalInfo: { name: 'Dataset Name', role: 'Dataset role', email: 'dataset@example.test', socialLinks: { github: 'https://github.com/default', linkedin: 'https://linkedin.com/default' } }, projectsData: [{ id: 'project-one', title: 'Existing project' }], skillsData: [{ id: 'skills-one', title: 'Core', skills: [] }] },
    assets: { portrait: { localPath: '/portrait.png' }, resume: { localPath: '/resume.pdf' } },
  };
  const result = await service.initializeDraftFromLocalPortfolio('admin', payload);
  assert.equal(result.initialized, true);
  assert.equal(result.snapshot.content.personalInfo.name, 'Saved Name');
  assert.equal(result.snapshot.content.personalInfo.role, 'Saved role');
  assert.equal(result.snapshot.content.personalInfo.email, 'dataset@example.test');
  assert.equal(result.snapshot.content.personalInfo.socialLinks.github, 'https://github.com/saved');
  assert.equal(result.snapshot.content.personalInfo.socialLinks.linkedin, 'https://linkedin.com/default');
  assert.equal(result.snapshot.content.projectsData.length, 1);
  assert.equal(result.snapshot.assets.portrait.localPath, '/portrait.png');
  const initializedAt = result.snapshot.localPortfolioSeededAt;
  const second = await service.initializeDraftFromLocalPortfolio('admin', { content: validContent('Different'), assets: {} });
  assert.equal(second.initialized, false);
  assert.equal(second.snapshot.content.personalInfo.name, 'Saved Name');
  assert.equal(second.snapshot.localPortfolioSeededAt, initializedAt);
  assert.equal(state.currentVersion, 0);
});

test('initialization upgrades a legacy draft that predates the seed version marker', async () => {
  const { service } = memoryModels();
  const draft = await service.getOrCreateDraft('admin');
  delete draft.localPortfolioSeedVersion;
  const result = await service.initializeDraftFromLocalPortfolio('admin', {
    content: validContent(), assets: {}, seedVersion: 2,
  });
  assert.equal(result.initialized, true);
  assert.equal(result.snapshot.localPortfolioSeedVersion, 2);
  assert.equal(result.snapshot.content.personalInfo.name, 'Narayan Sahu');
});
