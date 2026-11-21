export const ROLE_VALUES = Object.freeze([
  'public',
  'volunteer',
  'partner',
  'admin',
  'staf_internal',
  'magang',
]);

export function requireRole(allowedRoles, context = {}, options = {}) {
  const allowed = Array.isArray(allowedRoles) ? allowedRoles : [];

  if (!context || context.authenticated !== true) {
    return { allowed: false, status: 401, reason: 'unauthenticated' };
  }

  if (allowed.length === 0 || !ROLE_VALUES.includes(context.role) || !allowed.includes(context.role)) {
    return { allowed: false, status: 403, reason: 'forbidden' };
  }

  if (options.requirePsAdminMetadata && context.appMetadataRole !== 'admin') {
    return { allowed: false, status: 403, reason: 'metadata_mismatch' };
  }

  if (options.requireMatchingMetadata && context.appMetadataRole !== context.role) {
    return { allowed: false, status: 403, reason: 'metadata_mismatch' };
  }

  if (Array.isArray(options.allowedOrganizationStatuses)) {
    if (!options.allowedOrganizationStatuses.includes(context.organizationStatus)) {
      return { allowed: false, status: 403, reason: 'inactive_organization' };
    }
    if (options.requireOrgLink && context.profileOrgId && context.profileOrgId !== context.organizationId) {
      return { allowed: false, status: 403, reason: 'unlinked_organization' };
    }
  }

  return { allowed: true, status: 200, reason: 'ok' };
}
