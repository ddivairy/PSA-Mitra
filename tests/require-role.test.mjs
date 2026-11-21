import test from 'node:test';
import assert from 'node:assert/strict';
import { requireRole, ROLE_VALUES } from '../lib/auth/role-policy.mjs';

const session = (role, extra = {}) => ({ authenticated: true, role, appMetadataRole: role, ...extra });

test('mengenal peran internal baru', () => {
  assert.ok(ROLE_VALUES.includes('staf_internal'));
  assert.ok(ROLE_VALUES.includes('magang'));
});

test('mengizinkan peran yang tercantum', () => {
  assert.deepEqual(requireRole(['admin'], session('admin')), { allowed: true, status: 200, reason: 'ok' });
  assert.deepEqual(requireRole(['staf_internal', 'magang'], session('magang')), { allowed: true, status: 200, reason: 'ok' });
});

test('menolak sesi tanpa autentikasi', () => {
  assert.deepEqual(requireRole(['admin'], { authenticated: false, role: 'admin' }), { allowed: false, status: 401, reason: 'unauthenticated' });
});

test('menolak daftar peran kosong, peran asing, dan peran yang tidak diizinkan', () => {
  assert.equal(requireRole([], session('admin')).reason, 'forbidden');
  assert.equal(requireRole(['admin'], session('unknown')).reason, 'forbidden');
  assert.equal(requireRole(['admin'], session('partner')).reason, 'forbidden');
});

test('memverifikasi metadata admin PSA', () => {
  assert.equal(requireRole(['admin'], session('admin', { appMetadataRole: undefined }), { requirePsAdminMetadata: true }).reason, 'metadata_mismatch');
  assert.equal(requireRole(['admin'], session('admin'), { requirePsAdminMetadata: true }).allowed, true);
});

test('memverifikasi metadata yang sama dengan peran profil', () => {
  assert.equal(requireRole(['partner'], session('partner', { appMetadataRole: 'admin' }), { requireMatchingMetadata: true }).reason, 'metadata_mismatch');
  assert.equal(requireRole(['partner'], session('partner'), { requireMatchingMetadata: true }).allowed, true);
});

test('memverifikasi status organisasi mitra', () => {
  const options = { allowedOrganizationStatuses: ['approved'], requireOrgLink: true };
  const base = session('partner', { profileOrgId: 'org-1', organizationId: 'org-1', organizationStatus: 'approved' });
  assert.equal(requireRole(['partner'], base, options).allowed, true);
  assert.equal(requireRole(['partner'], { ...base, organizationStatus: 'suspended' }, options).reason, 'inactive_organization');
  assert.equal(requireRole(['partner'], { ...base, organizationId: 'org-2' }, options).reason, 'unlinked_organization');
});

test('menerima status revisi saat opsi mengizinkan', () => {
  const context = session('partner', { organizationStatus: 'revision_required' });
  assert.equal(requireRole(['partner'], context, { allowedOrganizationStatuses: ['approved'] }).allowed, false);
  assert.equal(requireRole(['partner'], context, { allowedOrganizationStatuses: ['approved', 'revision_required'] }).allowed, true);
});
