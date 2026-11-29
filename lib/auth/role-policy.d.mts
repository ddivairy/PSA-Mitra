export type RoleValue = 'public' | 'volunteer' | 'partner' | 'admin' | 'staf_internal' | 'magang' | 'super_admin';

export interface RoleContext {
  authenticated?: boolean;
  role?: RoleValue | string;
  appMetadataRole?: string;
  organizationStatus?: string;
  organizationId?: string;
  profileOrgId?: string | null;
}

export interface RoleOptions {
  requirePsAdminMetadata?: boolean;
  requireSuperAdminMetadata?: boolean;
  requireMatchingMetadata?: boolean;
  allowedOrganizationStatuses?: string[];
  requireOrgLink?: boolean;
}

export type RoleDecisionReason = 'ok' | 'unauthenticated' | 'forbidden' | 'metadata_mismatch' | 'inactive_organization' | 'unlinked_organization';

export interface RoleDecision {
  allowed: boolean;
  status: 200 | 401 | 403;
  reason: RoleDecisionReason;
}

export declare const ROLE_VALUES: readonly RoleValue[];
export declare const INTERNAL_ASSIGNABLE_ROLES: readonly RoleValue[];

export declare function requireRole(
  allowedRoles: readonly (RoleValue | string)[],
  context?: RoleContext,
  options?: RoleOptions,
): RoleDecision;
