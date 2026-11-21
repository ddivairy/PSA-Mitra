import { requireRole } from '@/lib/auth/require-role';

export async function requirePsaAdmin() {
  const auth = await requireRole(['admin'], {
    requirePsAdminMetadata: true,
    forbiddenMessage: 'Akses khusus admin PSA.',
    missingProfileStatus: 403,
    missingProfileMessage: 'Akses khusus admin PSA.',
    profileLookupErrorMessage: 'Gagal memverifikasi profil admin.',
    profileLookupErrorStatus: 503,
  });
  if ('error' in auth) return { error: auth.error, status: auth.status };
  return { db: auth.db, user: auth.user };
}
