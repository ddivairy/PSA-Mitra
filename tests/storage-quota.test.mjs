import test from 'node:test';
import assert from 'node:assert/strict';
import { checkStorageQuota, releaseStorageQuota } from '../lib/storage-quota.mjs';

test('storage quota allows uploads until the file count is reached', () => {
  const key = `quota-files-${Date.now()}`;
  assert.equal(checkStorageQuota(key, 10, { maxFiles: 2, maxBytes: 1000, now: 1000 }).allowed, true);
  assert.equal(checkStorageQuota(key, 10, { maxFiles: 2, maxBytes: 1000, now: 1100 }).allowed, true);
  const blocked = checkStorageQuota(key, 10, { maxFiles: 2, maxBytes: 1000, now: 1200 });
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.reason, 'files');
});

test('storage quota blocks oversized total bytes and releases reservations', () => {
  const key = `quota-bytes-${Date.now()}`;
  assert.equal(checkStorageQuota(key, 600, { maxFiles: 5, maxBytes: 1000, now: 2000 }).allowed, true);
  const blocked = checkStorageQuota(key, 500, { maxFiles: 5, maxBytes: 1000, now: 2100 });
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.reason, 'bytes');
  releaseStorageQuota(key, 600);
  assert.equal(checkStorageQuota(key, 500, { maxFiles: 5, maxBytes: 1000, now: 2200 }).allowed, true);
});

test('storage quota window expires old usage', () => {
  const key = `quota-window-${Date.now()}`;
  assert.equal(checkStorageQuota(key, 900, { maxFiles: 1, maxBytes: 1000, windowMs: 1000, now: 3000 }).allowed, true);
  assert.equal(checkStorageQuota(key, 900, { maxFiles: 1, maxBytes: 1000, windowMs: 1000, now: 3500 }).allowed, false);
  assert.equal(checkStorageQuota(key, 900, { maxFiles: 1, maxBytes: 1000, windowMs: 1000, now: 4100 }).allowed, true);
});
