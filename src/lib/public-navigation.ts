export const PUBLIC_ROUTES = {
  home: '/',
  about: '/tentang',
  programs: '/program',
  partners: '/mitra-terdaftar',
  becomePartner: '/menjadi-mitra',
  registerVolunteer: '/daftar-relawan',
  registerPartner: '/pengajuan-mitra',
  legalPrivacy: '/kebijakan-privasi',
  legalTerms: '/ketentuan-penggunaan',
} as const;

export const PUBLIC_NAV_ITEMS = [
  { href: PUBLIC_ROUTES.home, label: 'Beranda' },
  { href: PUBLIC_ROUTES.about, label: 'Tentang PSA' },
  { href: PUBLIC_ROUTES.programs, label: 'Program Kolaborasi' },
  { href: PUBLIC_ROUTES.partners, label: 'Mitra Terdaftar' },
  { href: PUBLIC_ROUTES.becomePartner, label: 'Menjadi Mitra' },
] as const;

export function isPublicNavActive(pathname: string, href: string) {
  if (href === '/') return pathname === '/';
  if (href === '/program') return pathname === '/program' || pathname.startsWith('/program/');
  return pathname === href;
}

import {
  PORTAL_PATHS as portalPaths,
  WORKSPACE_PREFIXES as workspacePrefixes,
  isWorkspacePath as isWorkspacePathInternal,
  tabFromPath as tabFromPathInternal,
  pathForTab as pathForTabInternal,
  defaultTabForRole as defaultTabForRoleInternal,
  dashboardTabForRole as dashboardTabForRoleInternal,
  portalTabReducer as portalTabReducerInternal,
  type PortalTabAction,
  type PortalTabState,
} from './portal-tabs.mjs';

export const PORTAL_PATHS = portalPaths;
export const WORKSPACE_PREFIXES = workspacePrefixes;

export function isWorkspacePath(path: string) {
  return isWorkspacePathInternal(path);
}

export function tabFromPath(path: string) {
  return tabFromPathInternal(path);
}

export function pathForTab(tab: string) {
  return pathForTabInternal(tab);
}

export function defaultTabForRole(role: string) {
  return defaultTabForRoleInternal(role);
}

export function dashboardTabForRole(role: string) {
  return dashboardTabForRoleInternal(role);
}

export function portalTabReducer(state: PortalTabState, action: PortalTabAction) {
  return portalTabReducerInternal(state, action);
}

export function getPostLoginRedirect(role: string) {
  if (role === 'magang' || role === 'staf_internal') return '/hub';
  const tab = dashboardTabForRoleInternal(role);
  return tab ? portalPaths[tab] : '/';
}
