import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { PUBLIC_PATHS, resolvePublicOrigin } from '../lib/public-site.mjs';

test('origin publik mengikuti alamat aplikasi', () => {
  assert.equal(resolvePublicOrigin('https://partnership.punyaskill.id'), 'https://partnership.punyaskill.id');
  assert.equal(resolvePublicOrigin(' https://partnership.punyaskill.id/ '), 'https://partnership.punyaskill.id');
});

test('origin publik null bila kosong atau tidak valid', () => {
  for (const value of ['', 'bukan-url', 'javascript:alert(1)']) assert.equal(resolvePublicOrigin(value), null);
});

test('setiap halaman di sitemap punya berkas halaman', () => {
  for (const path of PUBLIC_PATHS) {
    assert.ok(existsSync(new URL(`../app/(publik)${path === '/' ? '' : path}/page.tsx`, import.meta.url)), path);
  }
});
