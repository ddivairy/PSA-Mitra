import test from 'node:test';
import assert from 'node:assert/strict';
import { parseAuthHash } from '../lib/auth/recovery-hash.mjs';

test('parseAuthHash membaca sesi recovery implicit flow dari hash', () => {
  const result = parseAuthHash('#access_token=abc.def&refresh_token=xyz&type=recovery&expires_in=3600&token_type=bearer');
  assert.deepEqual(result, {
    kind: 'recovery',
    accessToken: 'abc.def',
    refreshToken: 'xyz',
    type: 'recovery',
  });
});

test('parseAuthHash membaca error otp_expired dari hash', () => {
  const result = parseAuthHash('#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired');
  assert.equal(result.kind, 'error');
  assert.equal(result.error, 'access_denied');
  assert.equal(result.code, 'otp_expired');
  assert.match(result.description, /invalid or has expired/);
});

test('parseAuthHash mengabaikan hash tanpa sesi atau error', () => {
  assert.deepEqual(parseAuthHash(''), { kind: 'none' });
  assert.deepEqual(parseAuthHash('#section=1'), { kind: 'none' });
});
