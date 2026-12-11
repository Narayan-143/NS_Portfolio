const DISPATCH_INTERVAL_MS = 10_000;
const CLAIM_LEASE_MS = 2 * 60_000;
const HOOK_TIMEOUT_MS = 10_000;
const PRODUCTION_TIMEOUT_MS = 8_000;
const RETRY_BASE_MS = 30_000;
const RETRY_MAX_MS = 15 * 60_000;
const VERIFY_RETRY_MAX_MS = 2 * 60_000;
const DEPLOYED_RECONCILE_INTERVAL_MS = 2 * 60_000;
const MAX_TRIGGER_ATTEMPTS = 5;
const MAX_VERIFICATION_ATTEMPTS = 12;

const isRecord = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const dateOrNull = (value) => value instanceof Date && Number.isFinite(value.getTime()) ? value : null;

function validateProductionUrl(value) {
  if (!value) return '';
  let parsed;
  try { parsed = new URL(value); } catch { throw new Error('VERCEL_PRODUCTION_URL must be a valid HTTPS origin.'); }
  if (parsed.protocol !== 'https:' || parsed.username || parsed.password || parsed.search || parsed.hash || parsed.pathname !== '/') {
    throw new Error('VERCEL_PRODUCTION_URL must be an HTTPS origin without credentials, path, query parameters, or a fragment.');
  }
  return parsed.origin;
}

function validateDeployHookUrl(value) {
  if (!value) return '';
  let parsed;
  try { parsed = new URL(value); } catch { throw new Error('VERCEL_DEPLOY_HOOK_URL must be a valid HTTPS URL.'); }
  if (parsed.protocol !== 'https:' || parsed.username || parsed.password || parsed.search || parsed.hash) {
    throw new Error('VERCEL_DEPLOY_HOOK_URL must be an HTTPS URL without credentials, query parameters, or a fragment.');
  }
  return parsed.toString();
}

function publicStatus(state, deploymentConfigured) {
  const currentVersion = state?.currentVersion || 0;
  const stored = state?.deployment;
  const savedStatus = stored?.publishedVersion === currentVersion && stored?.status
    ? stored.status
    : deploymentConfigured && currentVersion > 0 ? 'pending' : 'not_configured';
  const confirmedForCurrent = stored?.deployedVersion === currentVersion;
  const status = savedStatus === 'deployed' && !confirmedForCurrent
    ? deploymentConfigured ? 'pending' : 'not_configured'
    : !deploymentConfigured && savedStatus !== 'deployed' ? 'not_configured' : savedStatus;
  return {
    publishedVersion: currentVersion > 0 ? currentVersion : null,
    status,
    attempts: status === 'pending' || status === 'deploying' || status === 'failed' ? stored?.attempts || 0 : 0,
    verificationAttempts: stored?.verificationAttempts || 0,
    lastAttemptAt: stored?.lastAttemptAt || null,
    nextRetryAt: stored?.nextRetryAt || null,
    lastError: status === 'not_configured' ? '' : typeof stored?.lastError === 'string' ? stored.lastError : '',
    deployHookAcceptedAt: stored?.deployHookAcceptedAt || null,
    productionVerifiedAt: stored?.productionVerifiedAt || null,
    deployedVersion: stored?.deployedVersion || null,
  };
}

function intentForVersion(version, previousDeployment, deploymentConfigured, now) {
  return {
    publishedVersion: version,
    status: deploymentConfigured ? 'pending' : 'not_configured',
    attempts: 0,
    verificationAttempts: 0,
    lastAttemptAt: null,
    nextRetryAt: deploymentConfigured ? now : null,
    lastError: '',
    deployHookAcceptedAt: null,
    productionVerifiedAt: null,
    deployedVersion: previousDeployment?.deployedVersion || null,
    claimId: null,
    claimExpiresAt: null,
  };
}

function backoff(attempt) {
  return Math.min(RETRY_BASE_MS * (2 ** Math.max(0, attempt - 1)), RETRY_MAX_MS);
}

function retryDate(now, attempt) {
  return new Date(now.getTime() + backoff(attempt));
}

function verificationRetryDate(now, attempt) {
  const delay = Math.min(RETRY_BASE_MS * (2 ** Math.max(0, attempt - 1)), VERIFY_RETRY_MAX_MS);
  return new Date(now.getTime() + delay);
}

async function fetchWithTimeout(fetchImpl, url, options, timeoutMs, message) {
  const controller = new AbortController();
  let timeoutId;
  const timeout = new Promise((_, reject) => {
    timeoutId = setTimeout(() => {
      controller.abort();
      reject(new Error(message));
    }, timeoutMs);
  });
  try {
    return await Promise.race([fetchImpl(url, { ...options, signal: controller.signal }), timeout]);
  } catch (error) {
    if (error?.message === message) throw error;
    throw new Error(message);
  } finally {
    clearTimeout(timeoutId);
  }
}

async function fetchJsonWithTimeout(fetchImpl, url, options, timeoutMs, message) {
  const controller = new AbortController();
  let timeoutId;
  const timeout = new Promise((_, reject) => {
    timeoutId = setTimeout(() => {
      controller.abort();
      reject(new Error(message));
    }, timeoutMs);
  });
  try {
    return await Promise.race([(async () => {
      const response = await fetchImpl(url, { ...options, signal: controller.signal });
      return { response, body: await response.json() };
    })(), timeout]);
  } catch (error) {
    if (error?.message === message) throw error;
    if (error instanceof SyntaxError) throw new Error('The production artifact contains invalid JSON.');
    throw new Error('Could not verify the production portfolio version.');
  } finally {
    clearTimeout(timeoutId);
  }
}

function artifactVersion(artifact) {
  if (!isRecord(artifact) || artifact.source !== 'published' || !isRecord(artifact.snapshot)) {
    throw new Error('The production artifact has an invalid structure.');
  }
  const { content, assets, version, publishedAt } = artifact.snapshot;
  if (!Number.isSafeInteger(version) || version < 1 || typeof publishedAt !== 'string' ||
      !publishedAt.trim() || !Number.isFinite(Date.parse(publishedAt)) || !isRecord(content) ||
      !isRecord(content.personalInfo) || typeof content.personalInfo.name !== 'string' ||
      !content.personalInfo.name.trim() || !isRecord(assets) || !isRecord(assets.portrait) || !isRecord(assets.resume)) {
    throw new Error('The production artifact has an invalid structure.');
  }
  const providers = new Set(['local', 'cloudinary', 'external']);
  const resourceTypes = new Set(['image', 'raw', 'video', 'document', 'other']);
  for (const asset of [assets.portrait, assets.resume]) {
    if ((asset.provider !== undefined && !providers.has(asset.provider)) ||
        (asset.resourceType !== undefined && !resourceTypes.has(asset.resourceType)) ||
        ['assetId', 'secureUrl', 'altText', 'localPath', 'format'].some((key) => asset[key] !== undefined && typeof asset[key] !== 'string') ||
        (asset.bytes !== undefined && (!Number.isInteger(asset.bytes) || asset.bytes < 0))) {
      throw new Error('The production artifact has an invalid structure.');
    }
  }
  return version;
}

export const deploymentPolicy = Object.freeze({
  dispatchIntervalMs: DISPATCH_INTERVAL_MS,
  claimLeaseMs: CLAIM_LEASE_MS,
  hookTimeoutMs: HOOK_TIMEOUT_MS,
  productionTimeoutMs: PRODUCTION_TIMEOUT_MS,
  retryBaseMs: RETRY_BASE_MS,
  retryMaxMs: RETRY_MAX_MS,
  deployedReconcileIntervalMs: DEPLOYED_RECONCILE_INTERVAL_MS,
  maxTriggerAttempts: MAX_TRIGGER_ATTEMPTS,
  maxVerificationAttempts: MAX_VERIFICATION_ATTEMPTS,
});

export function createVercelDeploymentService({
  PublishingState,
  config = {},
  fetchImpl = globalThis.fetch,
  now = () => new Date(),
  hookTimeoutMs = HOOK_TIMEOUT_MS,
  productionTimeoutMs = PRODUCTION_TIMEOUT_MS,
  setIntervalImpl = globalThis.setInterval,
  clearIntervalImpl = globalThis.clearInterval,
} = {}) {
  if (!PublishingState) throw new TypeError('PublishingState model is required.');
  const deployHookUrl = validateDeployHookUrl(config.vercelDeployHookUrl || '');
  const productionUrl = validateProductionUrl(config.vercelProductionUrl || '');
  let interval = null;
  let processing = false;

  async function readState() {
    return PublishingState.findOne({ key: 'portfolio' });
  }

  async function ensureCurrentIntent(state) {
    const version = state?.currentVersion || 0;
    if (!version || !state.activePublishedSnapshotId) return state;
    const stored = state.deployment;
    const needsIntent = stored?.publishedVersion !== version ||
      (stored?.status === 'deployed' && stored?.deployedVersion !== version) ||
      (deployHookUrl && stored?.status === 'not_configured') ||
      (!deployHookUrl && stored?.status !== 'deployed' && stored?.status !== 'not_configured');
    if (!needsIntent) return state;

    const intent = intentForVersion(version, stored, Boolean(deployHookUrl), now());
    const filter = { key: 'portfolio', currentVersion: version, activePublishedSnapshotId: state.activePublishedSnapshotId };
    if (stored) {
      filter['deployment.publishedVersion'] = stored.publishedVersion;
      filter['deployment.status'] = stored.status;
    } else {
      filter.deployment = { $exists: false };
    }
    return (await PublishingState.findOneAndUpdate(
      filter,
      { $set: { deployment: intent } },
      { new: true },
    )) || readState();
  }

  async function getStatus() {
    return publicStatus(await readState(), Boolean(deployHookUrl));
  }

  async function retryCurrent() {
    let state = await readState();
    if (!state?.activePublishedSnapshotId || !state.currentVersion) {
      return publicStatus(state, Boolean(deployHookUrl));
    }
    if (!deployHookUrl) return publicStatus(state, false);
    state = await ensureCurrentIntent(state);
    const current = state?.deployment;
    if (current?.status === 'deployed' && current.deployedVersion === state.currentVersion) return publicStatus(state, true);
    if (current?.status === 'deploying' || current?.status === 'pending') return publicStatus(state, true);

    const reset = {
      ...intentForVersion(state.currentVersion, current, true, now()),
      attempts: 0,
      verificationAttempts: 0,
    };
    const updated = await PublishingState.findOneAndUpdate(
      { key: 'portfolio', currentVersion: state.currentVersion, activePublishedSnapshotId: state.activePublishedSnapshotId },
      { $set: { deployment: reset } },
      { new: true },
    );
    return publicStatus(updated || await readState(), true);
  }

  async function claimWork(state) {
    const status = state.deployment?.status;
    if (!['pending', 'deploying', 'deployed'].includes(status)) return null;
    const time = now();
    const dueAt = dateOrNull(state.deployment?.nextRetryAt);
    if (dueAt && dueAt > time) return null;
    if (status !== 'pending' && !dueAt) return null;
    const claimId = globalThis.crypto?.randomUUID?.() || `${time.getTime()}-${Math.random().toString(36).slice(2)}`;
    const filter = {
      key: 'portfolio',
      currentVersion: state.currentVersion,
      activePublishedSnapshotId: state.activePublishedSnapshotId,
      'deployment.publishedVersion': state.currentVersion,
      'deployment.status': status,
      $or: [
        { 'deployment.claimExpiresAt': null },
        { 'deployment.claimExpiresAt': { $exists: false } },
        { 'deployment.claimExpiresAt': { $lte: time } },
      ],
    };
    if (dueAt) filter['deployment.nextRetryAt'] = { $lte: time };
    const update = {
      $set: {
        'deployment.claimId': claimId,
        'deployment.claimExpiresAt': new Date(time.getTime() + CLAIM_LEASE_MS),
      },
    };
    if (status === 'pending') {
      update.$inc = { 'deployment.attempts': 1 };
      update.$set['deployment.lastAttemptAt'] = time;
    }
    const claimed = await PublishingState.findOneAndUpdate(filter, update, { new: true });
    return claimed ? { claimed, claimId, status } : null;
  }

  async function setTriggerFailure(claim, error) {
    const time = now();
    const attempts = claim.claimed.deployment?.attempts || 1;
    const exhausted = attempts >= MAX_TRIGGER_ATTEMPTS;
    const lastError = error?.message?.startsWith('Vercel Deploy Hook returned HTTP ')
      ? error.message
      : error?.message === 'The Vercel Deploy Hook request timed out.'
        ? error.message
        : 'Could not reach the Vercel Deploy Hook.';
    const update = {
      $set: {
        'deployment.status': exhausted ? 'failed' : 'pending',
        'deployment.nextRetryAt': exhausted ? null : retryDate(time, attempts),
        'deployment.lastError': lastError,
      },
      $unset: { 'deployment.claimId': 1, 'deployment.claimExpiresAt': 1 },
    };
    await PublishingState.updateOne({
      key: 'portfolio', currentVersion: claim.claimed.currentVersion,
      'deployment.publishedVersion': claim.claimed.currentVersion,
      'deployment.claimId': claim.claimId,
    }, update);
  }

  async function triggerHook(claim) {
    try {
      const response = await fetchWithTimeout(fetchImpl, deployHookUrl, {
        method: 'POST', headers: { Accept: 'application/json' }, cache: 'no-store',
      }, hookTimeoutMs, 'The Vercel Deploy Hook request timed out.');
      if (!response?.ok) throw new Error(`Vercel Deploy Hook returned HTTP ${response?.status || 0}.`);
      const acceptedAt = now();
      await PublishingState.updateOne({
        key: 'portfolio', currentVersion: claim.claimed.currentVersion,
        'deployment.publishedVersion': claim.claimed.currentVersion,
        'deployment.claimId': claim.claimId,
      }, {
        $set: {
          'deployment.status': 'deploying',
          'deployment.deployHookAcceptedAt': acceptedAt,
          'deployment.nextRetryAt': productionUrl ? new Date(acceptedAt.getTime() + RETRY_BASE_MS) : null,
          'deployment.lastError': '',
          'deployment.verificationAttempts': 0,
        },
        $unset: { 'deployment.claimId': 1, 'deployment.claimExpiresAt': 1 },
      });
    } catch (error) {
      await setTriggerFailure(claim, error);
    }
  }

  async function verifyProduction(claim) {
    if (!productionUrl) {
      await PublishingState.updateOne({
        key: 'portfolio', currentVersion: claim.claimed.currentVersion,
        'deployment.publishedVersion': claim.claimed.currentVersion,
        'deployment.claimId': claim.claimId,
      }, {
        $set: { 'deployment.nextRetryAt': null, 'deployment.lastError': '' },
        $unset: { 'deployment.claimId': 1, 'deployment.claimExpiresAt': 1 },
      });
      return;
    }

    const stateVersion = claim.claimed.currentVersion;
    const checkUrl = new URL('/published-portfolio.json', productionUrl);
    checkUrl.searchParams.set('verify', `${stateVersion}-${now().getTime()}`);
    let message = '';
    let actualVersion = null;
    try {
      const { response, body: artifact } = await fetchJsonWithTimeout(fetchImpl, checkUrl.toString(), {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          'Cache-Control': 'no-cache, no-store, max-age=0',
          Pragma: 'no-cache',
        },
        cache: 'no-store',
      }, productionTimeoutMs, 'Production version verification timed out.');
      if (!response?.ok) throw new Error(`Production version verification returned HTTP ${response?.status || 0}.`);
      actualVersion = artifactVersion(artifact);
      if (actualVersion !== stateVersion) message = `Production currently serves version ${actualVersion}; waiting for version ${stateVersion}.`;
    } catch (error) {
      message = error?.message?.startsWith('Production ') || error?.message === 'The production artifact has an invalid structure.' ||
        error?.message === 'The production artifact contains invalid JSON.'
        ? error.message
        : 'Could not verify the production portfolio version.';
    }

    const time = now();
    if (actualVersion === stateVersion) {
      await PublishingState.updateOne({
        key: 'portfolio', currentVersion: stateVersion,
        'deployment.publishedVersion': stateVersion,
        'deployment.claimId': claim.claimId,
      }, {
        $set: {
          'deployment.status': 'deployed',
          'deployment.deployedVersion': stateVersion,
          'deployment.productionVerifiedAt': time,
          'deployment.nextRetryAt': new Date(time.getTime() + DEPLOYED_RECONCILE_INTERVAL_MS),
          'deployment.lastError': '',
          'deployment.attempts': 0,
          'deployment.verificationAttempts': 0,
        },
        $unset: { 'deployment.claimId': 1, 'deployment.claimExpiresAt': 1 },
      });
      return;
    }

    const attempts = (claim.claimed.deployment?.verificationAttempts || 0) + 1;
    const productionDriftedAfterSuccess = claim.status === 'deployed' && actualVersion !== null;
    const exhausted = attempts >= MAX_VERIFICATION_ATTEMPTS;
    await PublishingState.updateOne({
      key: 'portfolio', currentVersion: stateVersion,
      'deployment.publishedVersion': stateVersion,
      'deployment.claimId': claim.claimId,
    }, {
      $set: {
        'deployment.status': productionDriftedAfterSuccess ? 'pending' : exhausted ? 'failed' : 'deploying',
        'deployment.verificationAttempts': productionDriftedAfterSuccess ? 0 : attempts,
        'deployment.attempts': productionDriftedAfterSuccess ? 0 : claim.claimed.deployment?.attempts || 0,
        'deployment.nextRetryAt': productionDriftedAfterSuccess ? time : exhausted ? null : verificationRetryDate(time, attempts),
        'deployment.lastError': productionDriftedAfterSuccess
          ? `Production serves version ${actualVersion}; re-deploying version ${stateVersion}.`
          : message || 'Production deployment has not reached the expected version.',
      },
      $unset: { 'deployment.claimId': 1, 'deployment.claimExpiresAt': 1 },
    });
  }

  async function processOnce() {
    if (processing || !deployHookUrl || typeof fetchImpl !== 'function') return;
    processing = true;
    try {
      let state = await readState();
      if (!state?.activePublishedSnapshotId || !state.currentVersion) return;
      state = await ensureCurrentIntent(state);
      if (!state?.deployment || state.deployment.publishedVersion !== state.currentVersion) return;
      const claim = await claimWork(state);
      if (!claim) return;
      if (claim.status === 'pending') await triggerHook(claim);
      else await verifyProduction(claim);
    } catch {
      // Durable intent and its lease allow a later dispatcher tick or restart to recover safely.
    } finally {
      processing = false;
    }
  }

  function start() {
    if (interval || !deployHookUrl) return;
    void processOnce();
    interval = setIntervalImpl(() => { void processOnce(); }, DISPATCH_INTERVAL_MS);
    interval?.unref?.();
  }

  function stop() {
    if (interval) clearIntervalImpl(interval);
    interval = null;
  }

  return { getStatus, retryCurrent, processOnce, start, stop };
}
