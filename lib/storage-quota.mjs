import { normalizeRateKey } from './rate-limit.mjs';

const usage = new Map();
const DEFAULT_MAX_BYTES = 50 * 1024 * 1024;
const DEFAULT_MAX_FILES = 5;
const DEFAULT_WINDOW_MS = 60 * 60 * 1000;

function prune(now) {
  for (const [key, entry] of usage) {
    if (entry.resetAt <= now) usage.delete(key);
  }
}

export function checkStorageQuota(key, fileBytes, options = {}) {
  const maxBytes = Number.isFinite(options.maxBytes) && options.maxBytes > 0 ? options.maxBytes : DEFAULT_MAX_BYTES;
  const maxFiles = Number.isFinite(options.maxFiles) && options.maxFiles > 0 ? Math.floor(options.maxFiles) : DEFAULT_MAX_FILES;
  const windowMs = Number.isFinite(options.windowMs) && options.windowMs > 0 ? options.windowMs : DEFAULT_WINDOW_MS;
  const now = Number.isFinite(options.now) ? options.now : Date.now();
  const size = Number.isFinite(fileBytes) && fileBytes >= 0 ? fileBytes : 0;
  const bucketKey = normalizeRateKey(key) || 'unknown';
  prune(now);
  const current = usage.get(bucketKey) || { count: 0, bytes: 0, resetAt: now + windowMs };
  const result = {
    allowed: true,
    reason: null,
    remainingBytes: Math.max(0, maxBytes - current.bytes - size),
    remainingFiles: Math.max(0, maxFiles - current.count - 1),
  };
  if (current.count + 1 > maxFiles) return { ...result, allowed: false, reason: 'files' };
  if (current.bytes + size > maxBytes) return { ...result, allowed: false, reason: 'bytes' };
  usage.set(bucketKey, { count: current.count + 1, bytes: current.bytes + size, resetAt: current.resetAt });
  return result;
}

export function releaseStorageQuota(key, fileBytes) {
  const bucketKey = normalizeRateKey(key) || 'unknown';
  const current = usage.get(bucketKey);
  if (!current) return;
  const size = Number.isFinite(fileBytes) && fileBytes >= 0 ? fileBytes : 0;
  const nextCount = Math.max(0, current.count - 1);
  const nextBytes = Math.max(0, current.bytes - size);
  if (nextCount === 0) usage.delete(bucketKey);
  else usage.set(bucketKey, { ...current, count: nextCount, bytes: nextBytes });
}
