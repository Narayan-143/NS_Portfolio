import { createLocalPortfolioView, createPortfolioView } from './portfolioDataView.js';

const isRecord = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const assetProviders = new Set(['local', 'cloudinary', 'external']);
const assetResourceTypes = new Set(['image', 'raw', 'video', 'document', 'other']);
let pageArtifactRequest;

export class PublishedArtifactError extends Error {
  constructor(message) {
    super(message);
    this.name = 'PublishedArtifactError';
  }
}

function validateAsset(asset, name) {
  if (!isRecord(asset)) throw new PublishedArtifactError(`The published artifact has no valid ${name} asset.`);
  if (asset.provider !== undefined && !assetProviders.has(asset.provider)) {
    throw new PublishedArtifactError(`The published artifact has an invalid ${name} asset provider.`);
  }
  if (asset.resourceType !== undefined && !assetResourceTypes.has(asset.resourceType)) {
    throw new PublishedArtifactError(`The published artifact has an invalid ${name} asset type.`);
  }
  for (const key of ['assetId', 'secureUrl', 'altText', 'localPath', 'format']) {
    if (asset[key] !== undefined && typeof asset[key] !== 'string') {
      throw new PublishedArtifactError(`The published artifact has an invalid ${name} asset field.`);
    }
  }
  if (asset.bytes !== undefined && (!Number.isInteger(asset.bytes) || asset.bytes < 0)) {
    throw new PublishedArtifactError(`The published artifact has an invalid ${name} asset size.`);
  }
}

export function validatePublishedArtifact(artifact) {
  if (!isRecord(artifact)) throw new PublishedArtifactError('The published portfolio artifact is not an object.');

  if (artifact.source === 'local-fallback' && artifact.snapshot === null && Object.keys(artifact).length === 2) {
    return { source: 'local-fallback', snapshot: null };
  }

  if (artifact.source !== 'published' || !isRecord(artifact.snapshot)) {
    throw new PublishedArtifactError('The published portfolio artifact has an unknown source or snapshot.');
  }

  const { content, assets, version, publishedAt } = artifact.snapshot;
  if (!Number.isSafeInteger(version) || version < 1) {
    throw new PublishedArtifactError('The published portfolio artifact has an invalid version.');
  }
  if (typeof publishedAt !== 'string' || !publishedAt.trim() || !Number.isFinite(Date.parse(publishedAt))) {
    throw new PublishedArtifactError('The published portfolio artifact has an invalid publication timestamp.');
  }
  if (!isRecord(content) || !isRecord(content.personalInfo) ||
      typeof content.personalInfo.name !== 'string' || !content.personalInfo.name.trim()) {
    throw new PublishedArtifactError('The published portfolio artifact has invalid portfolio content.');
  }
  if (!isRecord(assets)) throw new PublishedArtifactError('The published portfolio artifact has invalid assets.');
  validateAsset(assets.portrait, 'portrait');
  validateAsset(assets.resume, 'resume');

  return { source: 'published', snapshot: { content, assets, version, publishedAt } };
}

export async function fetchPublishedPortfolioArtifact({
  fetchImpl = globalThis.fetch,
  url = '/published-portfolio.json',
} = {}) {
  if (typeof fetchImpl !== 'function') throw new PublishedArtifactError('The browser does not support loading the published portfolio artifact.');

  let response;
  try {
    response = await fetchImpl(url, { method: 'GET', headers: { Accept: 'application/json' }, cache: 'no-cache' });
  } catch {
    throw new PublishedArtifactError('The published portfolio artifact could not be loaded from this site.');
  }

  if (!response?.ok) {
    if (response?.status === 404) throw new PublishedArtifactError('The published portfolio artifact is missing from this deployment.');
    throw new PublishedArtifactError('The published portfolio artifact request failed.');
  }

  let artifact;
  try {
    artifact = await response.json();
  } catch {
    throw new PublishedArtifactError('The published portfolio artifact contains invalid JSON.');
  }
  return validatePublishedArtifact(artifact);
}

export function getPublishedPortfolioArtifact(options) {
  pageArtifactRequest ||= fetchPublishedPortfolioArtifact(options);
  return pageArtifactRequest;
}

export function createPublishedArtifactView(artifact) {
  const validated = validatePublishedArtifact(artifact);
  if (validated.source === 'local-fallback') return createLocalPortfolioView({ dataStatus: 'unpublished' });
  const { content, assets, version, publishedAt } = validated.snapshot;
  return createPortfolioView(content, assets, {
    mode: 'public',
    dataStatus: 'published',
    version,
    publishedAt,
  });
}
