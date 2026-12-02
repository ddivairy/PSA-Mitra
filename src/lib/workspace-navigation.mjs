export const ADMIN_ROLES = Object.freeze(['admin', 'super_admin']);

export function isAdminRole(role) {
  return role === 'admin' || role === 'super_admin';
}

export function isSuperAdminRole(role) {
  return role === 'super_admin';
}

export function workspaceRoleFor(role) {
  return isAdminRole(role) ? 'admin' : role;
}

export function roleLabelFor(role) {
  if (isAdminRole(role)) return 'Admin PSA';
  if (role === 'partner') return 'Mitra';
  return 'Relawan';
}

export function kpiVariantFor(role) {
  if (isAdminRole(role)) return 'admin';
  if (role === 'partner') return 'partner';
  return 'volunteer';
}

export function portalClassFor(role) {
  return isAdminRole(role) ? 'admin-portal' : '';
}

export function dashboardClassFor(role) {
  if (role === 'partner') return 'partner-dashboard-main';
  if (isAdminRole(role)) return 'admin-dashboard-main';
  return 'pt-2';
}

export function menuForRole(role, options = {}) {
  const pendingPartnerships = options.pendingPartnerships ?? 0;
  const pendingProposals = options.pendingProposals ?? 0;
  const volunteerPending = options.volunteerPending ?? 0;

  if (role === 'volunteer') {
    return [
      { id: 'vol-dashboard', label: 'Dashboard', icon: 'LayoutDashboard' },
      { id: 'vol-applications', label: 'Aplikasi Saya', icon: 'FileText', badge: volunteerPending > 0 ? `${volunteerPending}` : undefined },
      { id: 'vol-profile', label: 'Profil Saya', icon: 'UserCheck' },
      { id: 'public-programs', label: 'Program PSA', icon: 'Search' },
    ];
  }

  if (role === 'partner') {
    return [
      { id: 'part-dashboard', label: 'Dashboard', icon: 'LayoutDashboard' },
      { id: 'part-programs', label: 'Program Kolaborasi', icon: 'FolderGit2' },
      { id: 'part-participants', label: 'Data Relawan', icon: 'Users' },
      { id: 'part-analytics', label: 'Analitik Program', icon: 'BarChart3' },
      { id: 'part-organization', label: 'Profil Organisasi', icon: 'Building2' },
      { id: 'part-settings', label: 'Pengaturan Akun', icon: 'Settings' },
    ];
  }

  if (isAdminRole(role)) {
    const adminMenu = [
      { id: 'admin-overview', label: 'Overview', icon: 'Gauge' },
      { id: 'admin-partnerships', label: 'Mitra', icon: 'Building2', badge: pendingPartnerships > 0 ? `${pendingPartnerships}` : undefined },
      { id: 'admin-proposals', label: 'Program', icon: 'FolderGit2', badge: pendingProposals > 0 ? `${pendingProposals}` : undefined },
      { id: 'admin-applications', label: 'Peserta', icon: 'Users' },
      { id: 'admin-analytics', label: 'Analytics', icon: 'BarChart3' },
      { id: 'admin-email-followups', label: 'Email Follow-up', icon: 'Mail' },
      { id: 'admin-banners', label: 'Banner', icon: 'ImageIcon' },
      { id: 'admin-settings', label: 'Pengaturan Akun', icon: 'Settings' },
    ];

    if (isSuperAdminRole(role)) {
      return [...adminMenu, { id: 'admin-users-activity', label: 'Pengguna & Role', icon: 'ShieldCheck' }];
    }

    return adminMenu;
  }

  return [];
}
