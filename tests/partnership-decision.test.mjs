import test from 'node:test';
import assert from 'node:assert/strict';
import { generateTemporaryPassword, validatePartnershipDecision } from '../lib/partnership/decision.mjs';

test('generateTemporaryPassword membuat password acak dengan panjang default', () => {
  const a = generateTemporaryPassword();
  const b = generateTemporaryPassword();
  assert.equal(a.length, 12);
  assert.equal(b.length, 12);
  assert.notEqual(a, b);
  assert.match(a, /^[A-Za-z0-9]+$/);
});

test('generateTemporaryPassword menghormati panjang minimum aman', () => {
  assert.equal(generateTemporaryPassword(8).length, 8);
  assert.equal(generateTemporaryPassword(16).length, 16);
  assert.equal(generateTemporaryPassword(3).length, 12);
});

test('validatePartnershipDecision menerima status valid', () => {
  assert.deepEqual(validatePartnershipDecision('approved', ''), { ok: true, notes: '' });
  assert.deepEqual(validatePartnershipDecision('under_review', '  cek  '), { ok: true, notes: 'cek' });
});

test('validatePartnershipDecision mewajibkan catatan untuk revisi dan tolak', () => {
  assert.equal(validatePartnershipDecision('revision_required', '').ok, false);
  assert.equal(validatePartnershipDecision('revision_required', '   ').ok, false);
  assert.equal(validatePartnershipDecision('rejected', '').ok, false);
  assert.deepEqual(validatePartnershipDecision('rejected', 'Dokumen belum lengkap'), { ok: true, notes: 'Dokumen belum lengkap' });
});

test('validatePartnershipDecision menolak status tidak valid', () => {
  assert.equal(validatePartnershipDecision('approved_but_wrong', '').ok, false);
  assert.equal(validatePartnershipDecision('', '').ok, false);
});
