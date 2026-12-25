const buckets = new Map();
const MAX_BUCKETS = 5000;
const DEFAULT_LIMIT = 10;
const DEFAULT_WINDOW_MS = 15 * 60 * 1000;
const MIN_FORM_DELAY_MS = 2000;
const MAX_FORM_AGE_MS = 24 * 60 * 60 * 1000;

export function normalizeRateKey(value) {
  if (typeof value !== 'string') return '';
  return value.trim().toLowerCase().slice(0, 255);
}

function cleanIp(value) {
  const trimmed = String(value || '').trim().replace(/^\[|\]$/g, '');
  return normalizeRateKey(trimmed.startsWith('::ffff:') ? trimmed.slice(7) : trimmed);
}

export function clientIpFromHeaders(headers) {
  if (!headers || typeof headers.get !== 'function') return 'unknown';
  const forwarded = headers.get('x-forwarded-for');
  if (forwarded) {
    const first = cleanIp(String(forwarded).split(',')[0]);
    if (first) return first;
  }
  const real = cleanIp(headers.get('x-real-ip'));
  return real || 'unknown';
}

function prune(now) {
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
}

export function checkRateLimit(scope, key, options = {}) {
  const limit = Number.isFinite(options.limit) && options.limit > 0 ? Math.floor(options.limit) : DEFAULT_LIMIT;
  const windowMs = Number.isFinite(options.windowMs) && options.windowMs > 0 ? Math.floor(options.windowMs) : DEFAULT_WINDOW_MS;
  const now = Number.isFinite(options.now) ? options.now : Date.now();
  if (buckets.size > MAX_BUCKETS) prune(now);
  const safeScope = normalizeRateKey(scope) || 'scope';
  const safeKey = normalizeRateKey(key) || 'unknown';
  const windowIndex = Math.floor(now / windowMs);
  const bucketKey = `${safeScope}:${safeKey}:${windowIndex}`;
  const existing = buckets.get(bucketKey);
  const count = (existing?.count || 0) + 1;
  const resetAt = (windowIndex + 1) * windowMs;
  buckets.set(bucketKey, { count, resetAt });
  if (buckets.size > MAX_BUCKETS * 2) prune(now);
  return {
    allowed: count <= limit,
    limit,
    remaining: Math.max(0, limit - count),
    retryAfterSeconds: Math.max(1, Math.ceil((resetAt - now) / 1000)),
    resetAt,
  };
}

export function checkFormTiming(honeypot, submittedAt, options = {}) {
  const now = Number.isFinite(options.now) ? options.now : Date.now();
  if (honeypot !== undefined && honeypot !== null && (typeof honeypot !== 'string' || honeypot.trim())) {
    return { ok: false, error: 'Pengajuan tidak dapat diproses.' };
  }
  const raw = typeof submittedAt === 'string' ? submittedAt.trim() : '';
  if (!/^\d{10,17}$/.test(raw)) return { ok: false, error: 'Formulir tidak valid. Muat ulang halaman dan coba lagi.' };
  const elapsed = now - Number(raw);
  if (!Number.isFinite(elapsed) || elapsed < MIN_FORM_DELAY_MS || elapsed > MAX_FORM_AGE_MS) {
    return { ok: false, error: 'Formulir tidak valid. Muat ulang halaman dan coba lagi.' };
  }
  return { ok: true, error: null };
}

export function rateLimitResponse(result, extraHeaders = {}) {
  return new Response(JSON.stringify({ error: 'Terlalu banyak permintaan. Coba lagi sebentar.' }), {
    status: 429,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
      'Retry-After': String(Math.max(1, Math.ceil(result.retryAfterSeconds || 1))),
      ...extraHeaders,
    },
  });
}
