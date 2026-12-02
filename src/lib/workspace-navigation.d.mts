export type WorkspaceRole = string;

export type PortalMenuItem = {
  id: string;
  label: string;
  icon: string;
  badge?: string;
};

export type MenuForRoleOptions = {
  pendingPartnerships?: number;
  pendingProposals?: number;
  volunteerPending?: number;
};

export const ADMIN_ROLES: readonly string[];

export function isAdminRole(role: WorkspaceRole): boolean;
export function isSuperAdminRole(role: WorkspaceRole): boolean;
export function workspaceRoleFor(role: WorkspaceRole): WorkspaceRole;
export function roleLabelFor(role: WorkspaceRole): string;
export function kpiVariantFor(role: WorkspaceRole): 'admin' | 'partner' | 'volunteer';
export function portalClassFor(role: WorkspaceRole): string;
export function dashboardClassFor(role: WorkspaceRole): string;
export function menuForRole(role: WorkspaceRole, options?: MenuForRoleOptions): PortalMenuItem[];
