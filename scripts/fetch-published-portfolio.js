import { randomUUID } from 'node:crypto';
import { mkdir, rename, rm, writeFile } from 'node:fs/promises';
import { basename, dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const SCRIPT_DIRECTORY = dirname(fileURLToPath(import.meta.url));
export const DEFAULT_OUTPUT_PATH = resolve(SCRIPT_DIRECTORY, '../public/published-portfolio.json');
export const DEFAULT_TIMEOUT_MS = 15_000;
const API_BASE_URL_ENV = 'PUBLISHED_PORTFOLIO_API_BASE_URL';

export class SnapshotGenerationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'SnapshotGenerationError';
  }
}

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function stableValue(value) {
  if (Array.isArray(value)) return value.map(stableValue);
  if (!isRecord(value)) return value;
  return Object.fromEntries(Object.keys(value).sort().map((key) => [key, stableValue(value[key])]));
}

function validateApiBaseUrl(value) {
  if (typeof value !== 'string' || !value.trim()) {
    throw new SnapshotGenerationError(`Set ${API_BASE_URL_ENV} to the backend API base URL (ending in /api/v1).`);
  }

  let parsed;
  try {
    parsed = new URL(value.trim());
  } catch {
    throw new SnapshotGenerationError(`${API_BASE_URL_ENV} must be a valid HTTP or HTTPS URL.`);
  }

  if (!['http:', 'https:'].includes(parsed.protocol) || parsed.username || parsed.password || parsed.search || parsed.hash) {
    throw new SnapshotGenerationError(`${API_BASE_URL_ENV} must be an HTTP or HTTPS URL without credentials, query parameters, or a fragment.`);
  }

  return parsed.toString().replace(/\/$/, '');
}

function validateAsset(asset, name) {
  if (!isRecord(asset)) throw new SnapshotGenerationError(`The published snapshot is missing a valid ${name} asset.`);
  const allowedProviders = new Set(['local', 'cloudinary', 'external']);
  const allowedTypes = new Set(['image', 'raw', 'video', 'document', 'other']);
  if (asset.provider !== undefined && !allowedProviders.has(asset.provider)) {
    throw new SnapshotGenerationError(`The published snapshot contains an invalid ${name} asset provider.`);
  }
  if (asset.resourceType !== undefined && !allowedTypes.has(asset.resourceType)) {
    throw new SnapshotGenerationError(`The published snapshot contains an invalid ${name} asset type.`);
  }
  for (const key of ['assetId', 'secureUrl', 'altText', 'localPath', 'format']) {
    if (asset[key] !== undefined && typeof asset[key] !== 'string') {
      throw new SnapshotGenerationError(`The published snapshot contains an invalid ${name} asset field.`);
    }
  }
  if (asset.bytes !== undefined && (!Number.isInteger(asset.bytes) || asset.bytes < 0)) {
    throw new SnapshotGenerationError(`The published snapshot contains an invalid ${name} asset size.`);
  }
}

export function validatePublishedSnapshot(snapshot) {
  if (!isRecord(snapshot)) throw new SnapshotGenerationError('The published API response did not include a snapshot object.');
  if (!Number.isSafeInteger(snapshot.version) || snapshot.version < 1) {
    throw new SnapshotGenerationError('The published snapshot version must be a positive integer.');
  }
  if (typeof snapshot.publishedAt !== 'string' || !snapshot.publishedAt.trim() || !Number.isFinite(Date.parse(snapshot.publishedAt))) {
    throw new SnapshotGenerationError('The published snapshot timestamp is missing or invalid.');
  }
  if (!isRecord(snapshot.content) || !isRecord(snapshot.content.personalInfo) ||
      typeof snapshot.content.personalInfo.name !== 'string' || !snapshot.content.personalInfo.name.trim()) {
    throw new SnapshotGenerationError('The published snapshot content is missing a valid personalInfo.name.');
  }
  if (!isRecord(snapshot.assets)) throw new SnapshotGenerationError('The published snapshot assets object is missing or invalid.');
  validateAsset(snapshot.assets.portrait, 'portrait');
  validateAsset(snapshot.assets.resume, 'resume');

  return {
    content: snapshot.content,
    assets: snapshot.assets,
    version: snapshot.version,
    publishedAt: snapshot.publishedAt,
  };
}

export function createPublishedArtifact(snapshot) {
  return {
    source: 'published',
    snapshot: validatePublishedSnapshot(snapshot),
  };
}

export function createUnpublishedArtifact() {
  return { source: 'local-fallback', snapshot: null };
}

export async function writeSnapshotArtifact(outputPath, artifact) {
  const destination = resolve(outputPath);
  const directory = dirname(destination);
  const temporaryPath = resolve(directory, `.${basename(destination)}.${process.pid}.${randomUUID()}.tmp`);
  const serialized = `${JSON.stringify(stableValue(artifact), null, 2)}\n`;

  await mkdir(directory, { recursive: true });
  try {
    await writeFile(temporaryPath, serialized, { encoding: 'utf8', flag: 'wx' });
    await rename(temporaryPath, destination);
  } catch {
    await rm(temporaryPath, { force: true }).catch(() => {});
    throw new SnapshotGenerationError('Could not atomically write the published portfolio artifact.');
  }
}

export async function generatePublishedPortfolio({
  env = process.env,
  fetchImpl = globalThis.fetch,
  outputPath = DEFAULT_OUTPUT_PATH,
  timeoutMs = DEFAULT_TIMEOUT_MS,
  allowUnpublished = false,
  logger = console,
} = {}) {
  const apiBaseUrl = validateApiBaseUrl(env[API_BASE_URL_ENV]);
  if (typeof fetchImpl !== 'function') throw new SnapshotGenerationError('This Node.js runtime does not provide fetch().');
  if (!Number.isInteger(timeoutMs) || timeoutMs < 1) throw new SnapshotGenerationError('The request timeout must be a positive integer.');

  logger.info?.('Fetching the latest published portfolio snapshot.');
  const controller = new AbortController();
  let timedOut = false;
  let timeoutHandle;
  const timeoutPromise = new Promise((_, reject) => {
    timeoutHandle = setTimeout(() => {
      timedOut = true;
      controller.abort();
      reject(new SnapshotGenerationError('The published portfolio request timed out.'));
    }, timeoutMs);
  });

  let response;
  try {
    response = await Promise.race([
      fetchImpl(`${apiBaseUrl}/public/portfolio`, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        signal: controller.signal,
      }),
      timeoutPromise,
    ]);
  } catch (error) {
    if (error instanceof SnapshotGenerationError) throw error;
    throw new SnapshotGenerationError(timedOut
      ? 'The published portfolio request timed out.'
      : 'Could not reach the published portfolio API. Check the build-time API base URL and backend availability.');
  } finally {
    clearTimeout(timeoutHandle);
  }

  if (response.status === 404) {
    if (!allowUnpublished) {
      throw new SnapshotGenerationError('The API has no published snapshot. Use the one-time --allow-unpublished option only for the intentional first deployment.');
    }
    const artifact = stableValue(createUnpublishedArtifact());
    await writeSnapshotArtifact(outputPath, artifact);
    logger.info?.('No publication exists; wrote an explicit local-fallback marker. Existing local portfolio data remains the fallback.');
    return artifact;
  }

  if (!response.ok) throw new SnapshotGenerationError(`The published portfolio API returned HTTP ${response.status}.`);

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new SnapshotGenerationError('The published portfolio API returned invalid JSON.');
  }

  if (!isRecord(payload) || payload.success !== true || !isRecord(payload.data)) {
    throw new SnapshotGenerationError('The published portfolio API response has an unexpected structure.');
  }

  const artifact = stableValue(createPublishedArtifact(payload.data.snapshot));
  await writeSnapshotArtifact(outputPath, artifact);
  logger.info?.(`Generated the published portfolio artifact for version ${artifact.snapshot.version}.`);
  return artifact;
}

const invokedPath = process.argv[1] ? pathToFileURL(resolve(process.argv[1])).href : '';
if (invokedPath === import.meta.url) {
  const args = process.argv.slice(2);
  const unknownArgs = args.filter((argument) => argument !== '--allow-unpublished');
  if (unknownArgs.length) {
    console.error('Published portfolio generation failed: use only the optional --allow-unpublished first-deployment flag.');
    process.exitCode = 1;
  } else generatePublishedPortfolio({ allowUnpublished: args.includes('--allow-unpublished') }).catch((error) => {
    const message = error instanceof SnapshotGenerationError
      ? error.message
      : 'Published portfolio generation failed unexpectedly.';
    console.error(`Published portfolio generation failed: ${message}`);
    process.exitCode = 1;
  });
}
