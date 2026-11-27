import { randomInt } from 'node:crypto';

const PASSWORD_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';

export function generateTemporaryPassword(length = 12) {
  const size = Number.isInteger(length) && length >= 8 ? length : 12;
  let value = '';
  for (let i = 0; i < size; i += 1) value += PASSWORD_CHARS[randomInt(PASSWORD_CHARS.length)];
  return value;
}

export function validatePartnershipDecision(status, notes) {
  const allowed = ['approved', 'under_review', 'revision_required', 'rejected'];
  if (!allowed.includes(status)) return { ok: false, error: 'Status keputusan tidak valid.' };
  const trimmed = typeof notes === 'string' ? notes.trim() : '';
  if ((status === 'revision_required' || status === 'rejected') && !trimmed) {
    return { ok: false, error: 'Catatan wajib diisi untuk revisi atau penolakan.' };
  }
  return { ok: true, notes: trimmed };
}
