export const PORTAL_PATHS = Object.freeze({
  'vol-dashboard': '/relawan/dashboard',
  'vol-applications': '/relawan/aplikasi',
  'vol-profile': '/relawan/profil',
  'public-programs': '/relawan/program',
  'part-dashboard': '/mitra/dashboard',
  'part-programs': '/mitra/program',
  'part-participants': '/mitra/relawan',
  'part-analytics': '/mitra/analitik',
  'part-organization': '/mitra/organisasi',
  'part-settings': '/mitra/pengaturan-akun',
  'admin-overview': '/admin/overview',
  'admin-dashboard': '/admin/dashboard',
  'admin-partnerships': '/admin/verifikasi-mitra',
  'admin-proposals': '/admin/program',
  'admin-applications': '/admin/seleksi-relawan',
  'admin-analytics': '/admin/analitik',
  'admin-users-activity': '/admin/users-activity',
  'admin-email-followups': '/admin/email-followups',
  'admin-banners': '/admin/banner',
  'admin-settings': '/admin/pengaturan-akun',
});

export const WORKSPACE_PREFIXES = Object.freeze(['/admin', '/mitra', '/relawan']);

const PATH_ALIASES = Object.freeze({
  '/admin/proposal': 'admin-proposals',
  '/admin/audit': 'admin-users-activity',
});

export function isWorkspacePath(path) {
  return WORKSPACE_PREFIXES.some(prefix => path === prefix || path.startsWith(`${prefix}/`));
}

export function tabFromPath(path) {
  if (PATH_ALIASES[path]) return PATH_ALIASES[path];
  return Object.entries(PORTAL_PATHS).find(([, value]) => value === path)?.[0] ?? null;
}

export function pathForTab(tab) {
  return PORTAL_PATHS[tab] ?? null;
}

export function defaultTabForRole(role) {
  if (role === 'admin' || role === 'super_admin') return 'admin-overview';
  if (role === 'partner') return 'part-dashboard';
  if (role === 'volunteer') return 'vol-dashboard';
  return null;
}

export function dashboardTabForRole(role) {
  if (role === 'volunteer') return 'vol-dashboard';
  if (role === 'partner') return 'part-dashboard';
  if (role === 'admin' || role === 'super_admin') return 'admin-dashboard';
  return null;
}

export function portalTabReducer(state, action) {
  if (action.type === 'WORKSPACE_REFRESH_DONE') return state;
  if (action.type !== 'ROUTE_CHANGED') return state;
  const role = action.role ?? state.role ?? null;
  const tab = tabFromPath(action.pathname) ?? (isWorkspacePath(action.pathname) ? defaultTabForRole(role) : null);
  return { path: action.pathname, tab, role };
}
