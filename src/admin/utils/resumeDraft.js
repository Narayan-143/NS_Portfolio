import { normalizeResumeUrl } from '../../data/resumeUrl.js';

export function buildResumeDraftUpdate(content = {}, source, asset = {}, externalUrl = '') {
  if (source === 'external') {
    const normalized = normalizeResumeUrl(externalUrl);
    if (!normalized.ok) return { ok: false, error: normalized.error };
    const resume = {
      ...asset,
      provider: 'external', assetId: '', secureUrl: normalized.url,
      resourceType: 'document', localPath: '',
    };
    return {
      ok: true,
      content: { ...content, personalInfo: { ...(content.personalInfo || {}), resumeSource: 'external', resumeUrl: normalized.url } },
      assets: { resume },
      href: normalized.url,
    };
  }

  if (source === 'upload' && asset.provider === 'cloudinary') {
    const uploaded = normalizeResumeUrl(asset.secureUrl);
    if (!uploaded.ok) return { ok: false, error: 'The selected Cloudinary resume does not contain a valid HTTPS URL. Upload the PDF again.' };
    const resume = { ...asset, provider: 'cloudinary', secureUrl: uploaded.url, resourceType: 'document', localPath: '' };
    return {
      ok: true,
      content: { ...content, personalInfo: { ...(content.personalInfo || {}), resumeSource: 'upload', resumeUrl: uploaded.url } },
      assets: { resume },
      href: uploaded.url,
    };
  }

  return { ok: false, error: 'Upload a PDF to Cloudinary before selecting Cloudinary Upload.' };
}
