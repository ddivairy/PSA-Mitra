export const ASSIGNABLE_INTERNAL_ROLES = ['staf_internal', 'magang', 'admin'];
export const PROTECTED_ROLES = ['super_admin', 'partner'];

export function canAssignInternalRole(targetRole) {
  return ASSIGNABLE_INTERNAL_ROLES.includes(targetRole);
}

export function validateRoleChange({ actorId, targetUser, nextRole, superAdminCount }) {
  if (!targetUser?.id) return { ok: false, error: 'Pengguna tidak ditemukan.', status: 404 };
  if (!canAssignInternalRole(nextRole)) return { ok: false, error: 'Role target tidak diizinkan. Gunakan staf_internal, magang, atau admin.', status: 400 };
  if (String(actorId) === String(targetUser.id)) return { ok: false, error: 'Anda tidak dapat mengubah role akun Anda sendiri.', status: 409 };
  if (targetUser.role === 'partner') return { ok: false, error: 'Akun mitra hanya dapat dikelola melalui alur pengajuan/approval mitra.', status: 409 };
  if (targetUser.role === 'super_admin') return { ok: false, error: 'Role super_admin tidak dapat diubah dari halaman ini.', status: 409 };
  if (targetUser.role === nextRole) return { ok: false, error: 'Role pengguna sudah sesuai.', status: 409 };
  if (nextRole === 'super_admin') return { ok: false, error: 'Penetapan super_admin tidak tersedia melalui aksi ini.', status: 409 };
  if (targetUser.role === 'super_admin' && superAdminCount <= 1) {
    return { ok: false, error: 'Tidak dapat menurunkan atau menghapus super_admin terakhir.', status: 409 };
  }
  return { ok: true };
}

export function sanitizeAuditDetails(details) {
  if (typeof details !== 'string') return '';
  return details
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[email-redacted]')
    .replace(/\b(?:\+62|62|0)8[0-9\- ]{7,14}\b/g, '[phone-redacted]')
    .replace(/\b\d{12,16}\b/g, '[number-redacted]')
    .slice(0, 1000);
}

export function normalizeRoleFilter(role) {
  if (typeof role !== 'string') return '';
  const value = role.trim();
  return ['public', 'volunteer', 'partner', 'admin', 'staf_internal', 'magang', 'super_admin'].includes(value) ? value : '';
}