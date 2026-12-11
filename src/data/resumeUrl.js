const DRIVE_HOSTS = new Set(['drive.google.com', 'www.drive.google.com']);

export function normalizeResumeUrl(input) {
  const value = String(input || '').trim();
  if (!value) return { ok: false, error: 'Enter an HTTPS URL for the resume PDF.' };
  let url;
  try { url = new URL(value); } catch { return { ok: false, error: 'Enter a complete URL, including https://.' }; }
  if (url.protocol !== 'https:' || url.username || url.password) return { ok: false, error: 'Resume links must use HTTPS and cannot contain embedded credentials.' };
  if (DRIVE_HOSTS.has(url.hostname.toLowerCase())) {
    const match = url.pathname.match(/\/file\/d\/([^/]+)/) || url.pathname.match(/\/document\/d\/([^/]+)/);
    const id = match?.[1] || url.searchParams.get('id');
    if (!id || url.pathname.includes('/folders/')) return { ok: false, error: 'Use a Google Drive file share link, not a folder link.' };
    const normalized = new URL('https://drive.google.com/uc');
    normalized.searchParams.set('export', 'download');
    normalized.searchParams.set('id', id);
    return { ok: true, url: normalized.toString(), provider: 'google-drive' };
  }
  return { ok: true, url: url.toString(), provider: 'external' };
}

export function getResumeSource(personalInfo = {}, resumeAsset = {}) {
  if (personalInfo.resumeSource === 'external' || personalInfo.resumeSource === 'upload') return personalInfo.resumeSource;
  if (resumeAsset.provider === 'external') return 'external';
  const profileUrl = normalizeResumeUrl(personalInfo.resumeUrl);
  const assetUrl = normalizeResumeUrl(resumeAsset.secureUrl);
  if (profileUrl.ok && profileUrl.provider !== 'google-drive' && profileUrl.url !== assetUrl.url) return 'external';
  if (profileUrl.ok && profileUrl.provider === 'google-drive') return 'external';
  return 'upload';
}

export function resolveResumeHref(personalInfo = {}, resumeAsset = {}) {
  const source = getResumeSource(personalInfo, resumeAsset);
  if (source === 'external') {
    const external = normalizeResumeUrl(personalInfo.resumeUrl);
    if (external.ok) return external.url;
    const assetUrl = normalizeResumeUrl(resumeAsset.secureUrl);
    return resumeAsset.provider === 'external' && assetUrl.ok ? assetUrl.url : '';
  }
  const uploaded = normalizeResumeUrl(resumeAsset.secureUrl);
  if (uploaded.ok) return uploaded.url;
  const localPath = resumeAsset.localPath;
  if (typeof localPath === 'string' && localPath.startsWith('/') && !localPath.startsWith('//')) return localPath;
  const legacyPath = personalInfo.resumeUrl;
  if (typeof legacyPath === 'string' && legacyPath.startsWith('/') && !legacyPath.startsWith('//')) return legacyPath;
  return '/resume.pdf';
}
