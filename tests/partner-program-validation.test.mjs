import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canPartnerEditProposal,
  getPartnerProposalStatusAfterSave,
  isAllowedPartnerProgramImage,
  isPartnerProgramOwner,
  validatePartnerProgramImageUpload,
  validatePartnerProgramPayload,
} from '../lib/program/partner-validation.mjs';

const orgId = 'org-1';
const validImage = `https://abc.supabase.co/storage/v1/object/public/program-media/${orgId}/cover.webp`;
const basePayload = {
  title: 'Program A',
  category: 'Pendidikan',
  summary: 'Ringkas',
  description: 'Deskripsi',
  objectives: ['Tujuan'],
  format: 'offline',
  province: 'Jawa Barat',
  city: 'Bandung',
  address: 'Jl. A',
  startDate: '2026-12-10',
  endDate: '2026-12-12',
  schedule: 'Sabtu',
  targetQuota: 10,
  requirements: ['Komitmen'],
  accessibilityInfo: 'Akses kursi roda',
  deadline: '2026-12-01',
  picName: 'PIC',
  picContact: '0812',
  image: validImage,
  saveAs: 'submitted',
};

test('validatePartnerProgramImageUpload menolak ukuran > 2MB dan tipe tidak valid', () => {
  assert.equal(validatePartnerProgramImageUpload({ type: 'image/png', size: 2 * 1024 * 1024 + 1 }).ok, false);
  assert.equal(validatePartnerProgramImageUpload({ type: 'image/gif', size: 100 }).ok, false);
  assert.equal(validatePartnerProgramImageUpload({ type: 'image/webp', size: 1024 }).ok, true);
});

test('isAllowedPartnerProgramImage hanya menerima gambar lokal atau milik org di storage publik', () => {
  assert.equal(isAllowedPartnerProgramImage('/images/default.jpg', orgId), true);
  assert.equal(isAllowedPartnerProgramImage(validImage, orgId), true);
  assert.equal(isAllowedPartnerProgramImage(`https://abc.supabase.co/storage/v1/object/public/program-media/org-2/cover.webp`, orgId), false);
  assert.equal(isAllowedPartnerProgramImage('javascript:alert(1)', orgId), false);
});

test('validatePartnerProgramPayload menolak tanggal/kuota/kepemilikan gambar tidak valid', () => {
  assert.equal(validatePartnerProgramPayload({ ...basePayload, startDate: '2026-12-01', endDate: '2026-11-01' }, { orgId, today: '2026-11-01' }).ok, false);
  assert.equal(validatePartnerProgramPayload({ ...basePayload, targetQuota: -1 }, { orgId, today: '2026-11-01' }).ok, false);
  assert.equal(validatePartnerProgramPayload({ ...basePayload, image: 'https://evil.com/a.png' }, { orgId, today: '2026-11-01' }).ok, false);
});

test('validatePartnerProgramPayload menerima payload valid', () => {
  const result = validatePartnerProgramPayload(basePayload, { orgId, today: '2026-11-01' });
  assert.equal(result.ok, true);
  assert.equal(result.data.partner_id, undefined);
  assert.equal(result.data.title, 'Program A');
});

test('ownership dan aturan edit proposal', () => {
  assert.equal(isPartnerProgramOwner('org-1', 'org-1'), true);
  assert.equal(isPartnerProgramOwner('org-1', 'org-2'), false);
  assert.equal(canPartnerEditProposal('draft'), true);
  assert.equal(canPartnerEditProposal('revision_required'), true);
  assert.equal(canPartnerEditProposal('submitted'), false);
  assert.equal(canPartnerEditProposal('approved'), false);
  assert.equal(getPartnerProposalStatusAfterSave('revision_required', 'submitted'), 'submitted');
  assert.equal(getPartnerProposalStatusAfterSave('revision_required', 'draft'), 'revision_required');
});