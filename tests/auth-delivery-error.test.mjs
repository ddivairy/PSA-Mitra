import test from 'node:test';
import assert from 'node:assert/strict';
import { authDeliveryFailure } from '../lib/auth/delivery-error.mjs';

test('kuota email project memberi Retry-After 3600', async () => {
  const response = authDeliveryFailure('over_email_send_rate_limit', 'email rate limit exceeded', 'Gagal kirim.');
  assert.equal(response.status, 429);
  assert.equal(response.headers.get('Retry-After'), '3600');
  const body = await response.json();
  assert.equal(body.code, 'over_email_send_rate_limit');
  assert.match(body.error, /2 email per jam/);
});

test('cooldown per alamat memakai detik dari pesan Supabase', async () => {
  const response = authDeliveryFailure(
    'over_email_send_rate_limit',
    'For security purposes, you can only request this after 42 seconds.',
    'Gagal kirim.',
  );
  assert.equal(response.status, 429);
  assert.equal(response.headers.get('Retry-After'), '42');
  const body = await response.json();
  assert.match(body.error, /Tunggu 42 detik/);
});

test('error non-rate-limit tetap 502 dengan kode', async () => {
  const response = authDeliveryFailure('email_address_not_authorized', 'Tidak diizinkan.', 'Gagal kirim.');
  assert.equal(response.status, 502);
  assert.equal(response.headers.get('Retry-After'), null);
  const body = await response.json();
  assert.match(body.error, /Gagal kirim\. Kode: email_address_not_authorized\./);
});
