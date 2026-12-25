import test from 'node:test';
import assert from 'node:assert/strict';
import { buildRevisionRequestMessage, canResubmitApplication, changedApplicationFields } from '../lib/partnership/resubmission.mjs';
import { hasFinishedAccountSetup } from '../lib/partnership/account-setup.mjs';

test('hanya pengajuan yang diminta revisi dan belum punya akun yang bisa dikirim ulang', () => {
  assert.equal(canResubmitApplication({ status: 'revision_required', account_status: 'not_created' }), true);
  assert.equal(canResubmitApplication({ status: 'revision_required', account_status: 'created' }), false);
  for (const status of ['submitted', 'under_review', 'approved', 'rejected']) {
    assert.equal(canResubmitApplication({ status, account_status: 'not_created' }), false);
  }
  assert.equal(canResubmitApplication(null), false);
});

test('log perubahan hanya memuat nama kolom, bukan isinya', () => {
  const changed = changedApplicationFields({ pic_phone: '0811', address: null, city: 'Bandung' }, { pic_phone: '0822', address: '', city: 'Bandung' });
  assert.deepEqual(changed, ['pic_phone']);
});

test('email revisi memuat catatan admin dan tautan formulir', () => {
  const { body } = buildRevisionRequestMessage({ picName: 'Ani', organizationName: 'Org', notes: 'Perbaiki alamat', formUrl: 'https://contoh.id/pengajuan-mitra' });
  assert.match(body, /Perbaiki alamat/);
  assert.match(body, /https:\/\/contoh\.id\/pengajuan-mitra/);
  assert.match(body, /email yang sama/);
});

test('setup akun dianggap selesai hanya setelah mitra membuat kata sandi', () => {
  assert.equal(hasFinishedAccountSetup({ app_metadata: { psa_role: 'partner', must_change_password: false } }), true);
  assert.equal(hasFinishedAccountSetup({ app_metadata: { psa_role: 'partner', must_change_password: true } }), false);
  assert.equal(hasFinishedAccountSetup({ app_metadata: { psa_role: 'partner' } }), false);
  assert.equal(hasFinishedAccountSetup(null), false);
});
