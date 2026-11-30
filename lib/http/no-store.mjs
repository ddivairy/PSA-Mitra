export const NO_STORE_HEADERS = Object.freeze({
  'Cache-Control': 'private, no-cache, no-store, must-revalidate, max-age=0',
  Pragma: 'no-cache',
  Expires: '0',
});

const DOCUMENT_LIMIT = 10 * 1024 * 1024;
const MEDIA_LIMIT = 2 * 1024 * 1024;
const DEFAULT_POST_LIMIT = 1 * 1024 * 1024;

export function noStoreHeaders(extra = {}) {
  return { ...NO_STORE_HEADERS, ...extra };
}

export function applyNoStoreHeaders(target, extra = {}) {
  for (const [key, value] of Object.entries(noStoreHeaders(extra))) target.set(key, value);
  return target;
}

export function uploadLimitForPath(pathname) {
  const path = typeof pathname === 'string' ? pathname.replace(/\/+$/, '') || '/' : '/';
  if (
    path === '/api/partner/organization/documents' ||
    path === '/api/public/partnership-applications' ||
    path === '/api/admin/partnership-applications' ||
    /^\/api\/partner\/programs\/[^/]+\/reports$/.test(path)
  ) return DOCUMENT_LIMIT;
  if (
    path === '/api/partner/program-media' ||
    path === '/api/admin/program-media' ||
    path === '/api/admin/banner-media'
  ) return MEDIA_LIMIT;
  return DEFAULT_POST_LIMIT;
}

export function isOversizedContentLength(contentLength, limitBytes) {
  if (typeof contentLength !== 'string' || !contentLength.trim()) return false;
  const length = Number(contentLength);
  if (!Number.isFinite(length) || length < 0) return false;
  return length > limitBytes;
}
