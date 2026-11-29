import test from 'node:test';
import assert from 'node:assert/strict';
import { validateAdminProgramPatch, validateProgramDetails } from '../lib/program/admin-validation.mjs';

const baseProgram = {
  title: 'Program A', category: 'Pendidikan', summary: 'Ringkas', description: 'Desk', objectives: [], format: 'offline',
  province: 'Jawa Barat', city: 'Bandung', address: 'Jl. A', start_date: '2026-12-10', end_date: '2026-12-12',
  schedule: 'Sabtu', target_quota: 10, requirements: [], accessibility_info: null, deadline: '2026-12-01',
  pic_name: 'PIC', pic_contact: '0812', image: 'https://example.com/a.jpg', proposal_status: 'submitted', published_status: 'draft',
};

test('validateProgramDetails menolak tanggal tidak valid', () => {
  const result = validateProgramDetails({ ...baseProgram, startDate: '2026-12-01', endDate: '2026-11-01', deadline: '2026-11-20' }, { today: '2026-11-01' });
  assert.equal(result.ok, false);
});

test('validateAdminProgramPatch mewajibkan catatan revisi/tolak', () => {
  assert.equal(validateAdminProgramPatch({ proposalStatus: 'revision_required' }, baseProgram).ok, false);
  assert.equal(validateAdminProgramPatch({ proposalStatus: 'rejected', notes: '' }, baseProgram).ok, false);
  assert.equal(validateAdminProgramPatch({ proposalStatus: 'rejected', notes: 'Alasan' }, baseProgram).ok, true);
});

test('validateAdminProgramPatch menolak publish tanpa proposal approved', () => {
  const result = validateAdminProgramPatch({ publicationStatus: 'published' }, baseProgram, { today: '2026-11-01' });
  assert.equal(result.ok, false);
});

test('validateAdminProgramPatch menerima edit detail dan publish setelah approved', () => {
  const result = validateAdminProgramPatch({
    proposalStatus: 'approved', publicationStatus: 'published', title: 'Program B',
  }, baseProgram, { today: '2026-11-01' });
  assert.equal(result.ok, true);
  assert.equal(result.detailData.title, 'Program B');
});
