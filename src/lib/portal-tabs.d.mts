export type PortalTabState = {
  path: string;
  tab: string | null;
  role: string | null;
};

export type PortalTabAction =
  | { type: 'ROUTE_CHANGED'; pathname: string; role?: string | null }
  | { type: 'WORKSPACE_REFRESH_DONE' };

export const PORTAL_PATHS: Readonly<Record<string, string>>;
export const WORKSPACE_PREFIXES: readonly string[];

export function isWorkspacePath(path: string): boolean;
export function tabFromPath(path: string): string | null;
export function pathForTab(tab: string): string | null;
export function defaultTabForRole(role: string): string | null;
export function dashboardTabForRole(role: string): string | null;
export function portalTabReducer(state: PortalTabState, action: PortalTabAction): PortalTabState;
