import { randomBytes } from 'node:crypto';
import mongoose from 'mongoose';
import { ApiError } from '../utils/http.js';
import { toPlainObject } from '../utils/toPlainObject.js';
import { emptyPortfolioContent, validatePublishContent } from '../validators/portfolio.js';

const LOCK_TTL_MS = 2 * 60 * 1000;
const validVersion = (value) => Number.isSafeInteger(value) && value > 0;
const execWithSession = (query, session) => session && query?.session ? query.session(session) : query;
const clone = (value) => toPlainObject(value);
const duplicateKey = (error) => error?.code === 11000;

function transactionUnsupported(error) {
  const message = String(error?.message || '');
  return error?.code === 20 || error?.code === 303 || error?.codeName === 'IllegalOperation' ||
    /transactions are not supported|transaction numbers are only allowed|replica set member or mongos/i.test(message);
}

function comparable(value) {
  if (value?.toObject) value = value.toObject();
  if (Array.isArray(value)) return value.map(comparable);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.keys(value).sort().filter((key) => !['_id', '__v', 'createdAt', 'updatedAt'].includes(key))
      .map((key) => [key, comparable(value[key])]));
  }
  return value;
}

function equal(left, right) {
  return JSON.stringify(comparable(left ?? null)) === JSON.stringify(comparable(right ?? null));
}

function isEmptyForImport(value) {
  if (value == null || value === '') return true;
  if (Array.isArray(value)) return value.length === 0;
  if (value && typeof value === 'object') return Object.keys(value).length === 0;
  return false;
}

function mergeMissingPortfolioValues(existing = {}, source = {}) {
  if (isEmptyForImport(existing)) return clone(source);
  if (!existing || typeof existing !== 'object' || Array.isArray(existing) ||
      !source || typeof source !== 'object' || Array.isArray(source)) return clone(existing);
  const merged = clone(existing);
  for (const [key, sourceValue] of Object.entries(source)) {
    if (!Object.prototype.hasOwnProperty.call(existing, key) || isEmptyForImport(existing[key])) {
      merged[key] = clone(sourceValue);
    } else if (existing[key] && sourceValue && typeof existing[key] === 'object' &&
        typeof sourceValue === 'object' && !Array.isArray(existing[key]) && !Array.isArray(sourceValue)) {
      merged[key] = mergeMissingPortfolioValues(existing[key], sourceValue);
    }
  }
  return merged;
}

function buildPortfolioComparison(draftContent = {}, publishedContent = {}, draftAssets = {}, publishedAssets = {}) {
  const sections = [
    ['Personal information', 'personalInfo'],
    ['About', 'about'],
    ['Hero', 'heroTechnologyCards'],
    ['Projects', 'projectsData'],
    ['Skills', 'skillsData'],
    ['Experience', 'experienceData'],
    ['Education', 'educationData'],
    ['Certifications', 'certificationsData'],
    ['Contact', 'contact'],
    ['Footer and navigation', 'footer'],
  ];
  const details = [];
  const summary = {};
  for (const [label, key] of sections) {
    const current = draftContent?.[key];
    const baseline = publishedContent?.[key];
    if (Array.isArray(current) || Array.isArray(baseline)) {
      const currentRows = Array.isArray(current) ? current : [];
      const baselineRows = Array.isArray(baseline) ? baseline : [];
      const stableId = (row) => row?.id ?? row?.name ?? row?.title ?? row?.href;
      const currentMap = new Map(currentRows.map((row, index) => [String(stableId(row) ?? index), row]));
      const baselineMap = new Map(baselineRows.map((row, index) => [String(stableId(row) ?? index), row]));
      const changes = { added: [], removed: [], modified: [] };
      for (const [id, row] of currentMap) {
        if (!baselineMap.has(id)) changes.added.push({ id, label: row.title || row.name || row.role || row.degree || id });
        else if (!equal(row, baselineMap.get(id))) changes.modified.push({ id, label: row.title || row.name || row.role || row.degree || id });
      }
      for (const [id, row] of baselineMap) {
        if (!currentMap.has(id)) changes.removed.push({ id, label: row.title || row.name || row.role || row.degree || id });
      }
      if (changes.added.length || changes.removed.length || changes.modified.length) {
        summary[label] = { added: changes.added.length, removed: changes.removed.length, modified: changes.modified.length };
        details.push({ section: label, key, ...changes });
      }
    } else if (!equal(current, baseline)) {
      summary[label] = { added: current == null ? 0 : 1, removed: current == null ? 1 : 0, modified: current == null || baseline == null ? 0 : 1 };
      details.push({ section: label, key, type: baseline == null ? 'added' : current == null ? 'removed' : 'modified' });
    }
  }
  // Technology highlights are also visitor-visible.
  for (const key of ['techStackHighlights', 'otherContent', 'availability']) {
    if (!equal(draftContent?.[key], publishedContent?.[key])) {
      const label = key === 'techStackHighlights' ? 'Technology highlights' : key === 'otherContent' ? 'Other section copy' : 'Availability';
      summary[label] = { added: publishedContent?.[key] == null ? 1 : 0, removed: draftContent?.[key] == null ? 1 : 0, modified: draftContent?.[key] != null && publishedContent?.[key] != null ? 1 : 0 };
      details.push({ section: label, key, type: summary[label].added ? 'added' : summary[label].removed ? 'removed' : 'modified' });
    }
  }
  if (!equal(draftAssets, publishedAssets)) {
    const added = publishedAssets == null || Object.keys(publishedAssets || {}).length === 0 ? 1 : 0;
    const removed = draftAssets == null || Object.keys(draftAssets || {}).length === 0 ? 1 : 0;
    summary['Media assets'] = { added, removed, modified: added || removed ? 0 : 1 };
    details.push({ section: 'Media assets', key: 'assets', type: added ? 'added' : removed ? 'removed' : 'modified' });
  }
  const totals = details.reduce((acc, section) => {
    if (section.added) acc.added += Array.isArray(section.added) ? section.added.length : Number(section.added);
    if (section.removed) acc.removed += Array.isArray(section.removed) ? section.removed.length : Number(section.removed);
    if (section.modified) acc.modified += Array.isArray(section.modified) ? section.modified.length : Number(section.modified);
    return acc;
  }, { added: 0, removed: 0, modified: 0 });
  return { hasChanges: details.length > 0, totals, summary, details };
}

export function createPortfolioService({ PortfolioSnapshot, PublishingState, mongooseClient = mongoose, deploymentConfigured = false }) {
  async function stateQuery(query, session) {
    return execWithSession(query, session);
  }

  async function withStateLock(work) {
    await PublishingState.ensureSingleton();
    const token = randomBytes(24).toString('base64url');
    const now = new Date();
    const lockedState = await PublishingState.findOneAndUpdate(
      { key: 'portfolio', $or: [
        { publishLockExpiresAt: null },
        { publishLockExpiresAt: { $exists: false } },
        { publishLockExpiresAt: { $lte: now } },
      ] },
      { $set: { publishLockToken: token, publishLockExpiresAt: new Date(now.getTime() + LOCK_TTL_MS) } },
      { new: true },
    );
    if (!lockedState) throw new ApiError(409, 'PUBLISH_IN_PROGRESS', 'Another portfolio state change is in progress. Please retry shortly.');
    try {
      return await work(token, lockedState);
    } finally {
      await PublishingState.updateOne(
        { key: 'portfolio', publishLockToken: token },
        { $unset: { publishLockToken: 1, publishLockExpiresAt: 1 } },
      ).catch(() => {});
    }
  }

  async function getDraftAtState(state, adminId, session) {
    if (state.activeDraftSnapshotId) {
      const active = await stateQuery(PortfolioSnapshot.findOne({ _id: state.activeDraftSnapshotId, status: 'draft' }), session);
      if (active) return active;
    }
    const published = state.activePublishedSnapshotId
      ? await stateQuery(PortfolioSnapshot.findOne({ _id: state.activePublishedSnapshotId, status: 'published' }), session)
      : null;
    const draft = await PortfolioSnapshot.create([{
      status: 'draft', version: state.currentVersion || 0,
      content: published ? clone(published.content) : emptyPortfolioContent(),
      assets: published ? clone(published.assets) : undefined,
      createdBy: adminId, changeNote: published ? 'Draft copied from published version ' + state.currentVersion : 'Initial editable draft',
    }], session ? { session } : undefined).then((rows) => Array.isArray(rows) ? rows[0] : rows);
    const updated = await stateQuery(PublishingState.findOneAndUpdate(
      { _id: state._id, activeDraftSnapshotId: state.activeDraftSnapshotId || null, currentVersion: state.currentVersion || 0 },
      { $set: { activeDraftSnapshotId: draft._id } }, { new: true, ...(session ? { session } : {}) },
    ), session);
    if (!updated) throw new ApiError(409, 'DRAFT_INITIALIZATION_CONFLICT', 'Could not initialize the draft. Please retry.');
    return draft;
  }

  async function getOrCreateDraft(adminId) {
    const state = await PublishingState.ensureSingleton();
    if (state.activeDraftSnapshotId) {
      const active = await PortfolioSnapshot.findOne({ _id: state.activeDraftSnapshotId, status: 'draft' });
      if (active) return active;
    }
    return withStateLock(async (_token, lockedState) => getDraftAtState(lockedState, adminId));
  }

  async function updateDraft(adminId, payload) {
    return withStateLock(async (_token, state) => {
      const draft = await getDraftAtState(state, adminId);
      const changes = { content: payload.content, changeNote: payload.changeNote ?? draft.changeNote };
      if (payload.assets) {
        const currentAssets = toPlainObject(draft.assets || {});
        changes.assets = { ...currentAssets, ...toPlainObject(payload.assets) };
      }
      const updated = await PortfolioSnapshot.findOneAndUpdate(
        { _id: draft._id, status: 'draft' }, { $set: changes }, { new: true, runValidators: true },
      );
      if (!updated) throw new ApiError(409, 'DRAFT_NOT_EDITABLE', 'The active draft is no longer editable.');
      return updated;
    });
  }

  async function initializeDraftFromLocalPortfolio(adminId, payload) {
    return withStateLock(async (lockToken, state) => {
      const draft = await getDraftAtState(state, adminId);
      const seedVersion = payload.seedVersion || 1;
      if ((state.currentVersion || 0) > 0 || state.activePublishedSnapshotId || (draft.localPortfolioSeedVersion || 0) >= seedVersion) {
        return { snapshot: draft, initialized: false };
      }
      const currentContent = clone(draft.content);
      const currentAssets = clone(draft.assets);
      const content = mergeMissingPortfolioValues(currentContent, payload.content);
      const assets = mergeMissingPortfolioValues(currentAssets, payload.assets || {});
      const updated = await PortfolioSnapshot.findOneAndUpdate(
        { _id: draft._id, status: 'draft', $or: [
          { localPortfolioSeedVersion: { $lt: seedVersion } },
          { localPortfolioSeedVersion: { $exists: false } },
        ] },
        { $set: { content, assets, localPortfolioSeededAt: draft.localPortfolioSeededAt || new Date(), localPortfolioSeedVersion: seedVersion } },
        { new: true, runValidators: true },
      );
      if (!updated) {
        const latest = await PortfolioSnapshot.findOne({ _id: draft._id, status: 'draft' });
        if ((latest?.localPortfolioSeedVersion || 0) >= seedVersion) return { snapshot: latest, initialized: false };
        throw new ApiError(409, 'DRAFT_INITIALIZATION_CONFLICT', 'The draft changed during portfolio initialization. Refresh and retry.');
      }
      return { snapshot: updated, initialized: true };
    });
  }

  async function getPublished() {
    const state = await PublishingState.findOne({ key: 'portfolio' });
    if (!state?.activePublishedSnapshotId) return null;
    return PortfolioSnapshot.findOne({ _id: state.activePublishedSnapshotId, status: 'published' });
  }

  async function getDraftPreview(adminId) {
    const draft = await getOrCreateDraft(adminId);
    return { content: draft.content, assets: draft.assets, updatedAt: draft.updatedAt, status: 'draft' };
  }

  async function validateSource(source) {
    const content = toPlainObject(source.content);
    const assets = toPlainObject(source.assets ?? {});
    const result = validatePublishContent(content, assets);
    if (!result.success) {
      const issues = result.error.issues.map((issue) => ({
        path: issue.path,
        code: issue.code,
        message: issue.message,
      }));
      throw new ApiError(400, 'PUBLISH_VALIDATION_ERROR', 'Draft content is not ready to publish.', issues);
    }
    return result.data;
  }

  async function createPublicationSnapshots({ state, source, adminId, changeNote, session }) {
    const { content, assets } = await validateSource(source);
    const nextVersion = (state.currentVersion || 0) + 1;
    const note = (changeNote || source.changeNote || '').trim().slice(0, 500);
    const publicationDate = new Date();
    const deployment = {
      publishedVersion: nextVersion,
      status: deploymentConfigured ? 'pending' : 'not_configured',
      attempts: 0,
      verificationAttempts: 0,
      lastAttemptAt: null,
      nextRetryAt: deploymentConfigured ? publicationDate : null,
      lastError: '',
      deployHookAcceptedAt: null,
      productionVerifiedAt: null,
      deployedVersion: state.deployment?.deployedVersion || null,
      claimId: null,
      claimExpiresAt: null,
    };
    const options = session ? { session } : undefined;
    const publishedRows = await PortfolioSnapshot.create([{
      status: 'published', version: nextVersion, publicationKey: nextVersion,
      content: clone(content), assets: clone(assets), changeNote: note,
      createdBy: adminId, publishedBy: adminId, publishedAt: publicationDate,
    }], options);
    const published = Array.isArray(publishedRows) ? publishedRows[0] : publishedRows;
    const draftRows = await PortfolioSnapshot.create([{
      status: 'draft', version: nextVersion, content: clone(content), assets: clone(assets),
      changeNote: 'Editing published version ' + nextVersion, createdBy: adminId,
    }], options);
    const nextDraft = Array.isArray(draftRows) ? draftRows[0] : draftRows;
    return { published, nextDraft, nextVersion, publicationDate, note, deployment };
  }

  async function commitTransaction(lockToken, source, adminId, changeNote) {
    const session = await mongooseClient.startSession();
    let result;
    try {
      await session.withTransaction(async () => {
        const state = await stateQuery(PublishingState.findOne({ key: 'portfolio' }).select('+publishLockToken'), session);
        if (!state || state.publishLockToken !== lockToken) throw new ApiError(409, 'PUBLISH_LOCK_LOST', 'The publishing lock expired. Please retry.');
        const publication = await createPublicationSnapshots({ state, source, adminId, changeNote, session });
        const pointerUpdate = await stateQuery(PublishingState.findOneAndUpdate(
          { _id: state._id, publishLockToken: lockToken, activeDraftSnapshotId: state.activeDraftSnapshotId || null,
            activePublishedSnapshotId: state.activePublishedSnapshotId || null, currentVersion: state.currentVersion || 0 },
          { $set: { activePublishedSnapshotId: publication.published._id, activeDraftSnapshotId: publication.nextDraft._id, currentVersion: publication.nextVersion, deployment: publication.deployment },
            $unset: { publishLockToken: 1, publishLockExpiresAt: 1 } },
          { new: true, session },
        ), session);
        if (!pointerUpdate) throw new ApiError(409, 'PUBLISH_STATE_CONFLICT', 'Publishing state changed. No version was published.');
        if (state.activePublishedSnapshotId) {
          await PortfolioSnapshot.updateOne(
            { _id: state.activePublishedSnapshotId, status: 'published' },
            { $set: { status: 'archived', archivedAt: publication.publicationDate } }, { session },
          );
        }
        if (state.activeDraftSnapshotId) await PortfolioSnapshot.deleteOne({ _id: state.activeDraftSnapshotId, status: 'draft' }, { session });
        result = publicationResult(publication, state);
      });
      return result;
    } finally {
      await session.endSession();
    }
  }

  function publicationResult(publication, previousState) {
    return {
      publishedSnapshot: {
        id: String(publication.published._id), version: publication.nextVersion,
        status: 'published', changeNote: publication.note, publishedAt: publication.publicationDate,
      },
      draftSnapshot: publication.nextDraft,
      previousPublishedVersion: previousState.currentVersion || null,
      publicationCommitted: true,
      deployment: {
        publishedVersion: publication.deployment.publishedVersion,
        status: publication.deployment.status,
        attempts: publication.deployment.attempts,
        lastAttemptAt: publication.deployment.lastAttemptAt,
        nextRetryAt: publication.deployment.nextRetryAt,
        lastError: publication.deployment.lastError,
        deployHookAcceptedAt: publication.deployment.deployHookAcceptedAt,
        productionVerifiedAt: publication.deployment.productionVerifiedAt,
        deployedVersion: publication.deployment.deployedVersion,
      },
    };
  }

  async function cleanupFailedPreparation(state, publication) {
    const latest = await PublishingState.findOne({ key: 'portfolio' });
    if (String(latest?.activePublishedSnapshotId) === String(publication.published._id)) {
      try {
        await PortfolioSnapshot.updateMany(
          { status: 'published', version: { $lte: state.currentVersion || 0 }, _id: { $ne: publication.published._id } },
          { $set: { status: 'archived', archivedAt: publication.publicationDate } },
        );
        if (state.activeDraftSnapshotId) await PortfolioSnapshot.deleteOne({ _id: state.activeDraftSnapshotId, status: 'draft' });
        await PortfolioSnapshot.deleteMany({ status: 'draft', _id: { $ne: publication.nextDraft._id } });
      } catch { /* Pointer and public content are already committed; history derives the active state from the pointer. */ }
      return true;
    }
    await PortfolioSnapshot.deleteOne({ _id: publication.published._id, status: 'published' }).catch(() => {});
    await PortfolioSnapshot.deleteOne({ _id: publication.nextDraft._id, status: 'draft' }).catch(() => {});
    return false;
  }

  async function commitFallback(lockToken, source, adminId, changeNote) {
    const state = await PublishingState.findOne({ key: 'portfolio' }).select('+publishLockToken');
    if (!state || state.publishLockToken !== lockToken) throw new ApiError(409, 'PUBLISH_LOCK_LOST', 'The publishing lock expired. Please retry.');
    const { content, assets } = await validateSource(source);
    // Remove any staged publication from an earlier interrupted fallback before reusing its version number.
    await PortfolioSnapshot.deleteMany({ status: 'published', version: { $gt: state.currentVersion || 0 } });
    const publication = await createPublicationSnapshots({
      state, source: { ...source, content, assets }, adminId, changeNote,
    });
    let swapped;
    try {
      swapped = await PublishingState.findOneAndUpdate(
        { _id: state._id, publishLockToken: lockToken, activeDraftSnapshotId: state.activeDraftSnapshotId || null,
          activePublishedSnapshotId: state.activePublishedSnapshotId || null, currentVersion: state.currentVersion || 0 },
        { $set: { activePublishedSnapshotId: publication.published._id, activeDraftSnapshotId: publication.nextDraft._id, currentVersion: publication.nextVersion, deployment: publication.deployment } },
        { new: true },
      );
    } catch (error) {
      if (await cleanupFailedPreparation(state, publication)) {
        return publicationResult(publication, state);
      }
      await cleanupFailedPreparation(state, publication);
      if (duplicateKey(error)) throw new ApiError(409, 'VERSION_CONFLICT', 'A publication with this version already exists. Please retry.');
      throw error;
    }
    if (!swapped) {
      if (await cleanupFailedPreparation(state, publication)) return publicationResult(publication, state);
      await cleanupFailedPreparation(state, publication);
      throw new ApiError(409, 'PUBLISH_STATE_CONFLICT', 'Publishing state changed. The previous published version remains active.');
    }

    try {
      await PortfolioSnapshot.updateMany(
        { status: 'published', version: { $lte: state.currentVersion || 0 }, _id: { $ne: publication.published._id } },
        { $set: { status: 'archived', archivedAt: publication.publicationDate } },
      );
      if (state.activeDraftSnapshotId) await PortfolioSnapshot.deleteOne({ _id: state.activeDraftSnapshotId, status: 'draft' });
      await PortfolioSnapshot.deleteMany({ status: 'draft', _id: { $ne: publication.nextDraft._id } });
    } catch {
      // The published pointer has already switched atomically. History responses derive the active status from the pointer.
    }
    return publicationResult(publication, state);
  }

  async function publishSource(adminId, sourceResolver, changeNote) {
    return withStateLock(async (lockToken, lockedState) => {
      const state = await PublishingState.findOne({ _id: lockedState._id }).select('+publishLockToken');
      if (!state || state.publishLockToken !== lockToken) throw new ApiError(409, 'PUBLISH_LOCK_LOST', 'The publishing lock expired. Please retry.');
      const source = await sourceResolver(state);
      await validateSource(source);
      try {
        return await commitTransaction(lockToken, source, adminId, changeNote);
      } catch (error) {
        if (!transactionUnsupported(error)) {
          if (error instanceof ApiError) throw error;
          if (duplicateKey(error)) throw new ApiError(409, 'VERSION_CONFLICT', 'A publication with this version already exists. Please retry.');
          throw error;
        }
        return commitFallback(lockToken, source, adminId, changeNote);
      }
    });
  }

  async function publishDraft(adminId, changeNote = '') {
    return publishSource(adminId, async (state) => {
      const draft = state.activeDraftSnapshotId
        ? await PortfolioSnapshot.findOne({ _id: state.activeDraftSnapshotId, status: 'draft' }).select('+publishLockToken')
        : null;
      if (!draft) throw new ApiError(404, 'DRAFT_NOT_FOUND', 'There is no active draft to publish.');
      return draft;
    }, changeNote);
  }

  async function discardDraft(adminId, initialBaseline) {
    return withStateLock(async (lockToken, state) => {
      const active = state.activeDraftSnapshotId
        ? await PortfolioSnapshot.findOne({ _id: state.activeDraftSnapshotId, status: 'draft' })
        : null;
      const published = state.activePublishedSnapshotId
        ? await PortfolioSnapshot.findOne({ _id: state.activePublishedSnapshotId, status: 'published' })
        : null;
      if (!published && !initialBaseline?.content) {
        throw new ApiError(400, 'DRAFT_BASELINE_REQUIRED', 'The initial portfolio content is required to restore an unpublished draft.');
      }
      const version = state.currentVersion || 0;
      // Atlas retains a unique { version, status } index. Reuse the current version's
      // draft instead of inserting a second draft with the same unique key.
      const existing = active?.version === version
        ? active
        : await PortfolioSnapshot.findOne({ status: 'draft', version });
      const content = published ? clone(published.content) : clone(initialBaseline.content);
      const assets = published ? clone(published.assets) : clone(initialBaseline.assets || {});
      const changeNote = published
        ? 'Draft restored from published version ' + version
        : 'Draft restored from initial portfolio data';
      const replacement = existing
        ? await PortfolioSnapshot.findOneAndUpdate(
          { _id: existing._id, status: 'draft' },
          { $set: {
            version, content, assets, changeNote,
            ...(!published ? {
              localPortfolioSeededAt: existing.localPortfolioSeededAt || new Date(),
              localPortfolioSeedVersion: initialBaseline.seedVersion || 1,
            } : {}),
          } },
          { new: true, runValidators: true },
        )
        : await PortfolioSnapshot.create({
          status: 'draft', version, content, assets, createdBy: adminId, changeNote,
          ...(!published ? {
            localPortfolioSeededAt: new Date(),
            localPortfolioSeedVersion: initialBaseline.seedVersion || 1,
          } : {}),
        });
      if (!replacement) throw new ApiError(409, 'DRAFT_DISCARD_CONFLICT', 'The active draft changed before it could be restored. Please retry.');
      const updated = await PublishingState.findOneAndUpdate(
        { _id: state._id, publishLockToken: lockToken, activeDraftSnapshotId: state.activeDraftSnapshotId || null,
          activePublishedSnapshotId: state.activePublishedSnapshotId || null, currentVersion: state.currentVersion || 0 },
        { $set: { activeDraftSnapshotId: replacement._id } }, { new: true },
      );
      if (!updated) {
        throw new ApiError(409, 'DRAFT_DISCARD_CONFLICT', 'The draft changed before it could be restored. Please retry.');
      }
      return replacement;
    });
  }

  async function listVersions() {
    const state = await PublishingState.findOne({ key: 'portfolio' });
    if (!state) return { currentVersion: 0, publishedAt: null, versions: [] };
    const rows = await PortfolioSnapshot.find({
      status: { $in: ['published', 'archived'] }, version: { $gt: 0, $lte: state.currentVersion || 0 },
    }).sort({ version: -1 }).select('version status changeNote publishedAt archivedAt createdAt publishedBy').populate('publishedBy', 'loginIdentifier');
    return {
      currentVersion: state.currentVersion || 0,
      publishedAt: state.activePublishedSnapshotId
        ? (await PortfolioSnapshot.findById(state.activePublishedSnapshotId).select('publishedAt'))?.publishedAt || null : null,
      versions: rows.map((row) => ({
        id: String(row._id), version: row.version,
        status: String(row._id) === String(state.activePublishedSnapshotId) ? 'published' : 'archived',
        changeNote: row.changeNote, publishedAt: row.publishedAt, archivedAt: row.archivedAt, createdAt: row.createdAt,
        publishedBy: row.publishedBy?.loginIdentifier || null,
      })),
    };
  }

  async function getVersion(version) {
    if (!validVersion(version)) throw new ApiError(400, 'INVALID_VERSION', 'Version must be a positive integer.');
    const state = await PublishingState.findOne({ key: 'portfolio' });
    if (!state || version > state.currentVersion) throw new ApiError(404, 'VERSION_NOT_FOUND', 'That portfolio version does not exist.');
    const snapshot = await PortfolioSnapshot.findOne({ version, status: { $in: ['published', 'archived'] } });
    if (!snapshot) throw new ApiError(404, 'VERSION_NOT_FOUND', 'That portfolio version does not exist.');
    return {
      id: String(snapshot._id), version: snapshot.version,
      status: String(snapshot._id) === String(state.activePublishedSnapshotId) ? 'published' : 'archived',
      changeNote: snapshot.changeNote, publishedAt: snapshot.publishedAt, archivedAt: snapshot.archivedAt,
      createdAt: snapshot.createdAt, content: snapshot.content, assets: snapshot.assets,
    };
  }

  async function compareDraft(adminId) {
    const [state, draft] = await Promise.all([
      PublishingState.findOne({ key: 'portfolio' }),
      getOrCreateDraft(adminId),
    ]);
    const published = state?.activePublishedSnapshotId
      ? await PortfolioSnapshot.findOne({ _id: state.activePublishedSnapshotId, status: 'published' })
      : null;
    return {
      draftUpdatedAt: draft.updatedAt || draft.createdAt,
      publishedVersion: state?.currentVersion || 0,
      publishedAt: published?.publishedAt || null,
      previousPublished: published ? {
        version: published.version,
        publishedAt: published.publishedAt,
        content: published.content,
        assets: published.assets,
      } : null,
      currentDraft: {
        version: draft.version,
        updatedAt: draft.updatedAt || draft.createdAt,
        content: draft.content,
        assets: draft.assets,
      },
      comparison: buildPortfolioComparison(draft.content, published?.content || {}, draft.assets, published?.assets),
    };
  }

  async function compareVersion(version, adminId) {
    const [historical, draft] = await Promise.all([getVersion(version), getOrCreateDraft(adminId)]);
    return {
      version: historical.version, status: historical.status, changeNote: historical.changeNote,
      previousSnapshot: {
        version: historical.version, publishedAt: historical.publishedAt,
        content: historical.content, assets: historical.assets,
      },
      currentDraft: {
        version: draft.version, updatedAt: draft.updatedAt || draft.createdAt,
        content: draft.content, assets: draft.assets,
      },
      comparison: buildPortfolioComparison(draft.content, historical.content, draft.assets, historical.assets),
    };
  }

  async function rollbackToVersion(adminId, version, changeNote = '') {
    if (!validVersion(version)) throw new ApiError(400, 'INVALID_VERSION', 'Version must be a positive integer.');
    return publishSource(adminId, async (state) => {
      if (version > (state.currentVersion || 0)) throw new ApiError(404, 'VERSION_NOT_FOUND', 'That portfolio version does not exist.');
      const historical = await PortfolioSnapshot.findOne({ version, status: { $in: ['published', 'archived'] } });
      if (!historical) throw new ApiError(404, 'VERSION_NOT_FOUND', 'That portfolio version does not exist.');
      return { content: historical.content, assets: historical.assets, changeNote: 'Rollback to version ' + version };
    }, changeNote || 'Rollback to version ' + version);
  }

  return {
    getOrCreateDraft, updateDraft, getPublished, getDraftPreview,
    initializeDraftFromLocalPortfolio,
    publishDraft, discardDraft, listVersions, getVersion, compareDraft, compareVersion, rollbackToVersion,
  };
}

export { buildPortfolioComparison, transactionUnsupported };
