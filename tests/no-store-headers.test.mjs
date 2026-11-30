import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyNoStoreHeaders,
  isOversizedContentLength,
  noStoreHeaders,
  uploadLimitForPath,
} from '../lib/http/no-store.mjs';

test('header anti-cache selalu hadir dan dapat digabung', () => {
  const headers = noStoreHeaders({ 'X-Test': '1' });
  assert.match(headers['Cache-Control'], /no-store/);
  assert.equal(headers['X-Test'], '1');

  const target = new Headers({ 'X-Lain': '2' });
  applyNoStoreHeaders(target);
  assert.equal(target.get('X-Lain'), '2');
  assert.match(target.get('Cache-Control'), /no-store/);
});

test('batas ukuran sesuai kategori endpoint', () => {
  const MB = 1024 * 1024;
  assert.equal(uploadLimitForPath('/api/public/partnership-applications'), 10 * MB);
  assert.equal(uploadLimitForPath('/api/partner/programs/abc/reports/'), 10 * MB);
  assert.equal(uploadLimitForPath('/api/partner/program-media'), 2 * MB);
  assert.equal(uploadLimitForPath('/api/admin/banner-media'), 2 * MB);
  assert.equal(uploadLimitForPath('/api/auth/callback'), MB);
});

test('content-length invalid tidak memblokir', () => {
  assert.equal(isOversizedContentLength(null, 1024), false);
  assert.equal(isOversizedContentLength('abc', 1024), false);
  assert.equal(isOversizedContentLength('1024', 1024), false);
  assert.equal(isOversizedContentLength('1025', 1024), true);
});
