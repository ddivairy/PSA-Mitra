export const PUBLIC_ROUTES = {
  home: '/',
  about: '/tentang',
  programs: '/program',
  partners: '/mitra-terdaftar',
  becomePartner: '/menjadi-mitra',
  registerVolunteer: '/daftar-relawan',
  registerPartner: '/pengajuan-mitra',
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

export const PORTAL_PATHS: Record<string, string> = {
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
};

export const WORKSPACE_PREFIXES = ['/admin', '/mitra', '/relawan'] as const;

export function isWorkspacePath(path: string) {
  return WORKSPACE_PREFIXES.some(prefix => path === prefix || path.startsWith(`${prefix}/`));
}

export function tabFromPath(path: string) {
  if (path === '/admin/proposal') return 'admin-proposals';
  if (path === '/admin/audit') return 'admin-users-activity';
  return Object.entries(PORTAL_PATHS).find(([, value]) => value === path)?.[0];
}

export function dashboardTabForRole(role: string) {
  if (role === 'volunteer') return 'vol-dashboard';
  if (role === 'partner') return 'part-dashboard';
  if (role === 'admin' || role === 'super_admin') return 'admin-dashboard';
  return null;
}

export function getPostLoginRedirect(role: string) {
  if (role === 'magang' || role === 'staf_internal') return '/hub';
  const tab = dashboardTabForRole(role);
  return tab ? PORTAL_PATHS[tab] : '/';
}
