import test from 'node:test';
import assert from 'node:assert/strict';
import { strictSafeNext } from '../lib/auth/safe-next.mjs';

const origin = 'https://psa.example';

test('menerima path internal beserta query dan fragmen', () => {
  assert.equal(strictSafeNext('/hub?tab=1#atas', `${origin}/auth/callback`), '/hub?tab=1#atas');
  assert.equal(strictSafeNext('/?auth=recovery', `${origin}/auth/callback`), '/?auth=recovery');
  assert.equal(strictSafeNext('/', `${origin}/auth/callback`), '/');
});

test('menolak input kosong, absolut, dan protocol-relative', () => {
  assert.equal(strictSafeNext('', `${origin}/auth/callback`), '/');
  assert.equal(strictSafeNext('   ', `${origin}/auth/callback`), '/');
  assert.equal(strictSafeNext('https://lain.example/path', `${origin}/auth/callback`), '/');
  assert.equal(strictSafeNext('//lain.example/path', `${origin}/auth/callback`), '/');
});

test('menolak backslash, encoded backslash, dan karakter kontrol', () => {
  assert.equal(strictSafeNext('/\\lain.example', `${origin}/auth/callback`), '/');
  assert.equal(strictSafeNext('/%5Clain.example', `${origin}/auth/callback`), '/');
  assert.equal(strictSafeNext('/%255Clain.example', `${origin}/auth/callback`), '/');
  assert.equal(strictSafeNext('/hub\nSet-Cookie: x=y', `${origin}/auth/callback`), '/');
});

test('menolak URL absolut ke origin lain', () => {
  assert.equal(strictSafeNext('https://lain.example/path', `${origin}/auth/callback`), '/');
  assert.equal(strictSafeNext('https://psa.example.evil.test/', `${origin}/auth/callback`), '/');
});
