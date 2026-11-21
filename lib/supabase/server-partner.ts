import { requireRole } from '@/lib/auth/require-role';

export async function requirePartnerSession(options: { allowRevision?: boolean } = {}) {
  const allowedStatuses = options.allowRevision
    ? ['approved', 'revision_required', 'submitted', 'under_review']
    : ['approved'];

  const auth = await requireRole(['partner'], {
    allowedOrganizationStatuses: allowedStatuses,
    requireOrgLink: true,
    forbiddenMessage: 'Akses khusus perwakilan mitra resmi PSA.',
    organizationMessage: 'Organisasi mitra belum aktif atau tidak tertaut secara valid ke akun ini.',
    missingProfileStatus: 404,
    missingProfileMessage: 'Profil pengguna tidak ditemukan.',
    profileLookupErrorMessage: 'Profil pengguna tidak ditemukan.',
    profileLookupErrorStatus: 404,
  });
  if ('error' in auth) return { error: auth.error, status: auth.status };
  return { db: auth.db, user: auth.user, profile: auth.profile, orgId: auth.orgId, orgName: auth.orgName };
}
