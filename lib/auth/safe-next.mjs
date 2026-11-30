const CONTROL_CHARACTERS = /[\u0000-\u001F\u007F]/u;
const ENCODED_BACKSLASH = /(?:%5c|%255c)/i;

export function strictSafeNext(rawNext, requestUrl) {
  const fallback = '/';
  if (typeof rawNext !== 'string') return fallback;
  const value = rawNext.trim();
  if (!value.startsWith('/') || value.startsWith('//')) return fallback;
  if (value.includes('\\') || CONTROL_CHARACTERS.test(value) || ENCODED_BACKSLASH.test(value)) return fallback;

  let base;
  try {
    base = new URL(requestUrl);
  } catch {
    return fallback;
  }

  let parsed;
  try {
    parsed = new URL(value, base);
  } catch {
    return fallback;
  }
  if (parsed.origin !== base.origin) return fallback;
  return `${parsed.pathname}${parsed.search}${parsed.hash}`;
}
