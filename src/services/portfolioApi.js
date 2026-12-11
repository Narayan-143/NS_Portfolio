import { adminReadCache } from './adminReadCache';
const defaultApiBaseUrl = import.meta.env.DEV ? 'http://localhost:4000/api/v1' : '/api/v1';
const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL || defaultApiBaseUrl).replace(/\/$/, '');
let csrfToken = '';
let unauthorizedHandler = null;

export const clearAdminReadCache = () => adminReadCache.clear();
const invalidateAdminReadCache = clearAdminReadCache;

export const setCsrfToken = (token) => { csrfToken = token || ''; };
export const setUnauthorizedHandler = (handler) => { unauthorizedHandler = handler; };

async function request(path, options = {}) {
  const method = (options.method || 'GET').toUpperCase();
  const headers = { Accept: 'application/json', ...(options.headers || {}) };
  const multipart = typeof FormData !== 'undefined' && options.body instanceof FormData;
  if (options.body !== undefined && !multipart) headers['Content-Type'] = 'application/json';
  if (!['GET', 'HEAD', 'OPTIONS'].includes(method) && csrfToken) headers['X-CSRF-Token'] = csrfToken;
  let response;
  try {
    response = await fetch(apiBaseUrl + path, {
      ...options, method, headers, credentials: options.credentials ?? 'include',
      body: options.body === undefined || multipart ? options.body : JSON.stringify(options.body),
    });
  } catch {
    throw new Error('Could not reach the portfolio API. Check that the backend is running.');
  }
  let result;
  try { result = await response.json(); } catch { throw new Error('The API returned an unreadable response.'); }
  if (!response.ok || result.success === false) {
    if (response.status === 401 && !path.endsWith('/auth/login')) {
      invalidateAdminReadCache();
      setCsrfToken('');
      unauthorizedHandler?.();
    }
    const error = new Error(result?.error?.message || 'The request failed.');
    error.status = response.status;
    error.code = result?.error?.code || 'REQUEST_FAILED';
    error.details = result?.error?.details;
    throw error;
  }
  return result.data;
}

export const portfolioApi = {
  login: async (loginIdentifier, password) => {
    invalidateAdminReadCache();
    const data = await request('/auth/login', { method: 'POST', body: { loginIdentifier, password } });
    setCsrfToken(data.csrfToken);
    return data;
  },
  logout: async () => {
    const data = await request('/auth/logout', { method: 'POST' });
    setCsrfToken('');
    invalidateAdminReadCache();
    return data;
  },
  me: async () => {
    const data = await request('/auth/me');
    setCsrfToken(data.csrfToken);
    return data;
  },
  getDraft: async ({ force = false } = {}) => adminReadCache.get('draft', () => request('/admin/portfolio/draft'), { force }),
  getPublishedPortfolio: async ({ signal } = {}) => request('/public/portfolio', { credentials: 'omit', cache: 'no-store', signal }),
  uploadMedia: async (kind, file) => {
    const body = new FormData();
    body.append('file', file);
    return request(`/admin/portfolio/media/${encodeURIComponent(kind)}`, { method: 'POST', body });
  },
  initializeDraft: async (content, assets, seedVersion) => { const result = await request('/admin/portfolio/draft/initialize', { method: 'POST', body: { content, assets, seedVersion } }); invalidateAdminReadCache(); return result; },
  saveDraft: async (content, assets, changeNote) => { const result = await request('/admin/portfolio/draft', { method: 'PUT', body: { content, ...(assets ? { assets } : {}), ...(changeNote ? { changeNote } : {}) } }); invalidateAdminReadCache(); return result; },
  previewDraft: async ({ force = false } = {}) => adminReadCache.get('preview', () => request('/admin/portfolio/preview'), { force }),
  discardDraft: async (content, assets, seedVersion) => { const result = await request('/admin/portfolio/draft/discard', { method: 'POST', body: { content, assets, seedVersion } }); invalidateAdminReadCache(); return result; },
  publishDraft: async (changeNote = '') => { const result = await request('/admin/portfolio/publish', { method: 'POST', body: { changeNote } }); invalidateAdminReadCache(); return result; },
  getDeploymentStatus: async () => request('/admin/portfolio/deployment'),
  retryDeployment: async () => request('/admin/portfolio/deployment/retry', { method: 'POST', body: {} }),
  listVersions: async ({ force = false } = {}) => adminReadCache.get('versions', () => request('/admin/portfolio/versions'), { force }),
  getVersion: async (version, { force = false } = {}) => adminReadCache.get(`version:${version}`, () => request(`/admin/portfolio/versions/${version}`), { force }),
  compareDraft: async ({ force = false } = {}) => adminReadCache.get('compareDraft', () => request('/admin/portfolio/compare'), { force }),
  compareVersion: async (version, { force = false } = {}) => adminReadCache.get(`compareVersion:${version}`, () => request(`/admin/portfolio/versions/${version}/compare`), { force }),
  rollback: async (version, changeNote = '') => { const result = await request(`/admin/portfolio/versions/${version}/rollback`, { method: 'POST', body: { changeNote } }); invalidateAdminReadCache(); return result; },
};

export default portfolioApi;
