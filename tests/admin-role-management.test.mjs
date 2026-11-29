import test from 'node:test';
import assert from 'node:assert/strict';
import { sanitizeAuditDetails, validateRoleChange } from '../lib/admin/role-management.mjs';

test('validateRoleChange menolak ubah role sendiri', () => {
  const result = validateRoleChange({ actorId: 'u1', targetUser: { id: 'u1', role: 'admin' }, nextRole: 'staf_internal', superAdminCount: 2 });
  assert.equal(result.ok, false);
});

test('validateRoleChange menolak akun partner dan role target tidak valid', () => {
  assert.equal(validateRoleChange({ actorId: 'a1', targetUser: { id: 'u2', role: 'partner' }, nextRole: 'admin', superAdminCount: 1 }).ok, false);
  assert.equal(validateRoleChange({ actorId: 'a1', targetUser: { id: 'u2', role: 'staf_internal' }, nextRole: 'volunteer', superAdminCount: 1 }).ok, false);
});

test('validateRoleChange menolak perubahan super_admin', () => {
  assert.equal(validateRoleChange({ actorId: 'a1', targetUser: { id: 'sa1', role: 'super_admin' }, nextRole: 'admin', superAdminCount: 1 }).ok, false);
});

test('validateRoleChange menerima perubahan internal role yang valid', () => {
  const result = validateRoleChange({ actorId: 'a1', targetUser: { id: 'u3', role: 'magang' }, nextRole: 'staf_internal', superAdminCount: 1 });
  assert.equal(result.ok, true);
});

test('sanitizeAuditDetails menyamarkan email/telepon/nomor panjang', () => {
  const sanitized = sanitizeAuditDetails('Hubungi user@example.com atau 081234567890 NIK 1234567890123456');
  assert.match(sanitized, /\[email-redacted\]/);
  assert.match(sanitized, /\[phone-redacted\]/);
  assert.match(sanitized, /\[number-redacted\]/);
  assert.doesNotMatch(sanitized, /user@example\.com/);
});