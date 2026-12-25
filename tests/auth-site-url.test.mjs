import test from 'node:test';
import assert from 'node:assert/strict';
import { buildAuthCallbackRedirect, resolveAuthRedirectOrigin } from '../lib/auth/site-url.mjs';

const originalUrl = process.env.NEXT_PUBLIC_APP_URL;
const originalEnv = process.env.NODE_ENV;

test.afterEach(() => {
  if (originalUrl === undefined) delete process.env.NEXT_PUBLIC_APP_URL;
  else process.env.NEXT_PUBLIC_APP_URL = originalUrl;
  if (originalEnv === undefined) delete process.env.NODE_ENV;
  else process.env.NODE_ENV = originalEnv;
});

test('production memakai canonical origin dan mengabaikan request.url localhost', () => {
  process.env.NODE_ENV = 'production';
  process.env.NEXT_PUBLIC_APP_URL = 'https://psa-mitra.vercel.app/';
  assert.equal(resolveAuthRedirectOrigin('http://localhost:5000/admin/verifikasi-mitra'), 'https://psa-mitra.vercel.app');
  assert.equal(
    buildAuthCallbackRedirect('http://localhost:5000/admin/verifikasi-mitra'),
    'https://psa-mitra.vercel.app/auth/callback?next=%2F%3Fauth%3Drecovery',
  );
});

test('production menolak env kosong, localhost, http, dan path non-root', () => {
  process.env.NODE_ENV = 'production';
  delete process.env.NEXT_PUBLIC_APP_URL;
  assert.throws(() => resolveAuthRedirectOrigin('http://localhost:5000/a'), /wajib diisi/);
  process.env.NEXT_PUBLIC_APP_URL = 'http://localhost:5000';
  assert.throws(() => resolveAuthRedirectOrigin('http://localhost:5000/a'), /HTTPS/);
  process.env.NEXT_PUBLIC_APP_URL = 'https://psa-mitra.vercel.app/auth/callback';
  assert.throws(() => resolveAuthRedirectOrigin('http://localhost:5000/a'), /origin penuh/);
});

test('development boleh fallback ke origin request saat env kosong', () => {
  process.env.NODE_ENV = 'development';
  delete process.env.NEXT_PUBLIC_APP_URL;
  assert.equal(resolveAuthRedirectOrigin('http://localhost:3000/admin'), 'http://localhost:3000');
});
