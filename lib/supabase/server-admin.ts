import { requireRole } from '@/lib/auth/require-role';

export async function requirePsaAdmin() {
  const auth = await requireRole(['admin', 'super_admin'], {
    requirePsAdminMetadata: true,
    forbiddenMessage: 'Akses khusus admin PSA.',
    missingProfileStatus: 403,
    missingProfileMessage: 'Akses khusus admin PSA.',
    profileLookupErrorMessage: 'Gagal memverifikasi profil admin.',
    profileLookupErrorStatus: 503,
  });
  if ('error' in auth) return { error: auth.error, status: auth.status };
  return { db: auth.db, user: auth.user, profile: auth.profile, role: auth.role };
}

export async function requireSuperAdmin() {
  const auth = await requireRole(['super_admin'], {
    requireSuperAdminMetadata: true,
    forbiddenMessage: 'Akses khusus super admin PSA.',
    missingProfileStatus: 403,
    missingProfileMessage: 'Akses khusus super admin PSA.',
    profileLookupErrorMessage: 'Gagal memverifikasi profil super admin.',
    profileLookupErrorStatus: 503,
  });
  if ('error' in auth) return { error: auth.error, status: auth.status };
  return { db: auth.db, user: auth.user, profile: auth.profile, role: auth.role };
}
