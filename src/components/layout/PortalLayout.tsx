'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  Users,
  Building2,
  LogOut,
  Home,
  FileText,
  UserCheck,
  FolderGit2,
  BarChart3,
  LayoutDashboard,
  Gauge,
  Search,
  Bell,
  Plus,
  Mail,
  Settings,
  ImageIcon,
  ShieldCheck,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { dashboardTabForRole } from '../../lib/public-navigation';
import { formatDateTime } from '../../lib/format-date-time';
import {
  dashboardClassFor,
  isAdminRole,
  kpiVariantFor,
  menuForRole,
  portalClassFor,
  roleLabelFor,
} from '../../lib/workspace-navigation.mjs';
import { Button } from '../ui';
const psaLogo = '/images/2D PSA LOGO.png';

const iconByName = {
  Users,
  Building2,
  FileText,
  UserCheck,
  FolderGit2,
  BarChart3,
  LayoutDashboard,
  Gauge,
  Search,
  Mail,
  Settings,
  ImageIcon,
  ShieldCheck,
} as const;

type PortalNavItem = {
  id: string;
  label: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  badge?: string | number;
};

interface PortalLayoutProps {
  currentTab: string;
  onNavigate: (tab: string) => void;
  onGoToPublic: () => void;
  onLogout: () => void;
  onOpenQuickAction?: () => void;
  children: React.ReactNode;
}

export const PortalLayout: React.FC<PortalLayoutProps> = ({
  currentTab,
  onNavigate,
  onGoToPublic,
  onLogout,
  onOpenQuickAction,
  children,
}) => {
  const { 
    role, 
    currentUser, 
    unreadNotifsCount,
    notifications,
    markNotificationsAsRead,
    partners,
    applications,
    programs,
    adminWorkspaceReady,
    adminWorkspaceError,
  } = useApp();

  const [topSearchQuery, setTopSearchQuery] = useState('');
  const [showNotifPopover, setShowNotifPopover] = useState(false);
  const [showProfilePopover, setShowProfilePopover] = useState(false);
  const railRef = useRef<HTMLElement>(null);
  const notifMenuRef = useRef<HTMLDivElement>(null);
  const profileMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setShowNotifPopover(false);
    setShowProfilePopover(false);
  }, [currentTab]);

  useEffect(() => {
    if (!showNotifPopover && !showProfilePopover) return;
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (showNotifPopover && !notifMenuRef.current?.contains(target)) setShowNotifPopover(false);
      if (showProfilePopover && !profileMenuRef.current?.contains(target)) setShowProfilePopover(false);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setShowNotifPopover(false);
      setShowProfilePopover(false);
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [showNotifPopover, showProfilePopover]);

  const pendingPartnerships = partners.filter(p => ['submitted', 'under_review', 'revision_required'].includes(p.status)).length;
  const pendingProposals = programs.filter(p => ['submitted', 'under_review', 'revision_required'].includes(p.proposalStatus)).length;
  const volunteerPending = applications.filter(a => (a.volunteerId === currentUser?.id) && (a.status === 'under_review' || a.status === 'submitted')).length;

  const navItems: PortalNavItem[] = menuForRole(role, { pendingPartnerships, pendingProposals, volunteerPending }).map((item) => ({
    id: item.id,
    label: item.label,
    icon: iconByName[item.icon as keyof typeof iconByName] ?? Search,
    badge: item.badge,
  }));

  const userName = currentUser?.name ? currentUser.name.split(' ')[0] : 'Pengguna';
  const userInitial = userName.charAt(0).toUpperCase();
  const dashboardTab = dashboardTabForRole(role);
  const profileAction = isAdminRole(role)
    ? { tab: 'admin-settings', label: 'Pengaturan akun' }
    : role === 'partner'
      ? { tab: 'part-settings', label: 'Pengaturan akun' }
      : role === 'volunteer'
        ? { tab: 'vol-profile', label: 'Profil saya' }
        : null;

  const currentOrg = partners.find(partner => partner.id === currentUser?.orgId) || partners[0];
  const orgPrograms = programs.filter(program => program.partnerId === currentOrg?.id);
  const orgProgramIds = orgPrograms.map(program => program.id);
  const orgApplications = applications.filter(application => orgProgramIds.includes(application.programId));
  const userApplications = applications.filter(application => application.volunteerId === currentUser?.id || application.volunteerEmail === currentUser?.email);
  const pageTitle = navItems.find(item => item.id === currentTab)?.label || 'Dashboard';
  const roleLabel = roleLabelFor(role);
  const kpiVariant = kpiVariantFor(role);
  const kpis = kpiVariant === 'admin'
    ? [
        { label: 'Mitra menunggu', value: pendingPartnerships },
        { label: 'Proposal ditinjau', value: pendingProposals },
        { label: 'Total aplikasi', value: applications.length },
        { label: 'Mitra disetujui', value: partners.filter(partner => partner.status === 'approved').length },
      ]
    : kpiVariant === 'partner'
      ? [
          { label: 'Program', value: orgPrograms.length },
          { label: 'Relawan mendaftar', value: orgApplications.length },
          { label: 'Program aktif', value: orgPrograms.filter(program => program.publishedStatus === 'published').length },
          { label: 'Status kemitraan', value: currentOrg?.status === 'approved' ? 'Aktif' : 'Review' },
        ]
      : [
          { label: 'Aplikasi terkirim', value: userApplications.length },
          { label: 'Sedang ditinjau', value: userApplications.filter(application => ['submitted', 'under_review'].includes(application.status)).length },
          { label: 'Diterima', value: userApplications.filter(application => application.status === 'accepted').length },
          { label: 'Program tersedia', value: programs.filter(program => program.publishedStatus === 'published').length },
        ];
  const handleActionClick = () => {
    if (onOpenQuickAction) {
      onOpenQuickAction();
    } else if (role === 'volunteer') {
      onNavigate('public-programs');
    } else if (role === 'partner') {
      onNavigate('part-programs');
    } else {
      onNavigate('admin-proposals');
    }
  };

  const getActionLabel = () => {
    if (role === 'volunteer') return '+ Jelajahi Program';
    if (role === 'partner') return '+ Buat Program';
    return '+ Evaluasi Baru';
  };

  return (
    <div className={`app-wrapper ${portalClassFor(role)}`}>
      {/* 
        ========================================================================
        AUTHENTIC SIDE RAIL NAVIGATION (from style.html)
        - .side-rail with curved organic border: 0 42px 60px 0 / 0 16% 23% 0
        - expands to 256px on hover/focus-within
        - visible on both mobile and desktop
        ========================================================================
      */}
      <aside
        ref={railRef}
        className="side-rail"
        aria-label="Main navigation"
        onMouseLeave={() => {
          if (document.activeElement instanceof HTMLElement && railRef.current?.contains(document.activeElement)) document.activeElement.blur();
        }}
      >
        <button
          type="button"
          className="rail-brand cursor-pointer select-none"
          onClick={(e) => {
            (e.currentTarget as HTMLElement).blur();
            if (dashboardTab) onNavigate(dashboardTab);
            else onGoToPublic();
          }}
          title="Ke Dashboard"
          aria-label="Ke Dashboard"
        >
          <img src={psaLogo} alt="Logo PSA" className="h-[34px] w-[34px] shrink-0 object-contain" />
          <div className="flex flex-1 overflow-hidden">
            <span className="brand-name font-black tracking-wider text-sm">PORTAL PSA</span>
          </div>
        </button>

        <nav className="rail-nav" aria-label="Dashboard sections">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;

            return (
              <button
                key={item.id}
                type="button"
                onClick={(e) => {
                  (e.currentTarget as HTMLElement).blur();
                  onNavigate(item.id);
                }}
                className={`rail-link ${isActive ? 'active' : ''}`}
                aria-label={item.label}
                aria-current={isActive ? 'page' : undefined}
              >
                <span className="rail-icon-slot">
                  <Icon size={20} className="h-6 w-6 shrink-0" />
                </span>
                <span className="rail-label truncate flex-1 items-center justify-between">
                  <span>{item.label}</span>
                  {item.badge && (
                    <span className="ml-2 mr-2 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[#E85D75] text-white">
                      {item.badge}
                    </span>
                  )}
                </span>
              </button>
            );
          })}

          {/* Quick links to Public Web & Logout */}
          <div className="rail-footer pt-4 mt-2 border-t border-white/10 space-y-1">
            <button
              type="button"
              onClick={(e) => {
                (e.currentTarget as HTMLElement).blur();
                onGoToPublic();
              }}
              className="rail-link text-slate-300 hover:text-white"
              title="Kunjungi Web Publik"
            >
              <span className="rail-icon-slot">
                <Home size={18} className="h-6 w-6 shrink-0" />
              </span>
              <span className="rail-label text-xs">Web Publik</span>
            </button>

            <button
              type="button"
              onClick={(e) => {
                (e.currentTarget as HTMLElement).blur();
                onLogout();
              }}
              className="rail-link text-[#E85D75] hover:bg-[#E85D75]/20"
              title="Keluar"
            >
              <span className="rail-icon-slot">
                <LogOut size={18} className="h-6 w-6 shrink-0" />
              </span>
              <span className="rail-label text-xs font-bold text-[#E85D75]">Keluar</span>
            </button>
          </div>
        </nav>
      </aside>

      {/* 
        ========================================================================
        WORKSPACE CONTAINER & TOPBAR (from style.html)
        ========================================================================
      */}
      <div className="workspace">
        <div className="dashboard-canvas">
        <header className={`topbar ${role === 'partner' ? 'partner-topbar' : ''}`}>
          <div className="page-heading">
            <h1>{pageTitle}</h1>
            <div className="breadcrumbs"><span>Portal PSA</span><span>/</span><span>{roleLabel}</span><span>/</span><span>{pageTitle}</span></div>
          </div>

          <div className="top-actions">
            {/* Search Shell */}
            <label className="search-shell" htmlFor="top-search">
              <Search size={16} className="text-[#64748B] shrink-0" aria-hidden="true" />
              <input
                id="top-search"
                type="search"
                value={topSearchQuery}
                onChange={(e) => setTopSearchQuery(e.target.value)}
                aria-label="Pencarian tugas atau program"
                placeholder="Cari tugas atau program..."
              />
            </label>

            <div className={`topbar-actions ${role === 'partner' && currentTab === 'part-programs' ? 'partner-program-actions' : ''}`}>
              {role === 'partner' && currentTab === 'part-programs' && (
                <button type="button" onClick={handleActionClick} className="navy-button flex min-w-0 items-center gap-1.5">
                  <Plus size={16} aria-hidden="true" />
                  <span className="min-w-0 whitespace-normal text-center leading-tight">Buat Proposal Program Baru</span>
                </button>
              )}
              <div className="relative" ref={notifMenuRef}>
                <button
                  type="button"
                  className="round-action"
                  aria-label="Notifikasi"
                  title="Notifikasi"
                  aria-expanded={showNotifPopover}
                  aria-controls="notification-popover"
                  onClick={() => {
                    setShowProfilePopover(false);
                    setShowNotifPopover(open => !open);
                    markNotificationsAsRead();
                  }}
                >
                  <Bell size={17} />
                  {unreadNotifsCount > 0 && <span className="dot" aria-hidden="true" />}
                </button>
                {showNotifPopover && (
                  <div id="notification-popover" className="absolute right-0 z-50 mt-2 w-80 max-w-[calc(100vw-32px)] rounded-2xl border border-slate-100 bg-white py-2 shadow-xl" role="region" aria-label="Notifikasi">
                    <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2">
                      <span className="text-xs font-bold text-[#0F172A]">Notifikasi</span>
                      <span className="text-[10px] text-[#64748B]">{notifications.length} pembaruan</span>
                    </div>
                    <div className="max-h-72 divide-y divide-slate-50 overflow-y-auto">
                      {notifications.length === 0 ? (
                        <div className="p-4 text-center text-xs text-[#64748B]">Tidak ada notifikasi baru</div>
                      ) : (
                        notifications.slice(0, 5).map(notification => (
                          <article key={notification.id} className="p-3 transition-colors hover:bg-slate-50">
                            <p className="text-xs font-bold text-[#0F172A]">{notification.title}</p>
                            <p className="mt-0.5 line-clamp-2 text-xs text-[#64748B]">{notification.message}</p>
                            <span className="mt-1 block text-[10px] text-[#5C80B6]">{formatDateTime(notification.timestamp)}</span>
                          </article>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
              <div className="relative" ref={profileMenuRef}>
                <button
                  type="button"
                  className="avatar cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--public-focus,#1d65ad)]"
                  aria-label="Buka detail profil"
                  title="Detail profil"
                  aria-expanded={showProfilePopover}
                  aria-controls="profile-popover"
                  onClick={() => {
                    setShowNotifPopover(false);
                    setShowProfilePopover(open => !open);
                  }}
                >
                  <span aria-hidden="true">{userInitial}</span>
                </button>
                {showProfilePopover && (
                  <div id="profile-popover" className="absolute right-0 z-50 mt-2 w-80 max-w-[calc(100vw-32px)] overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-xl" role="region" aria-label="Detail profil">
                    <div className="flex items-center gap-3 border-b border-slate-100 px-4 py-3">
                      <span className="avatar h-11 w-11 shrink-0 text-sm" aria-hidden="true">{userInitial}</span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-[#0F172A]">{currentUser?.name || 'Pengguna'}</p>
                        <p className="text-xs text-[#64748B]">{roleLabel}</p>
                      </div>
                    </div>
                    <dl className="space-y-2 px-4 py-3 text-xs">
                      <div className="flex gap-3">
                        <dt className="w-14 shrink-0 font-semibold text-[#475569]">Email</dt>
                        <dd className="min-w-0 break-all text-[#0F172A]">{currentUser?.email || 'Belum tersedia'}</dd>
                      </div>
                      <div className="flex gap-3">
                        <dt className="w-14 shrink-0 font-semibold text-[#475569]">Telepon</dt>
                        <dd className="text-[#0F172A]">{currentUser?.phone || 'Belum diisi'}</dd>
                      </div>
                    </dl>
                    {profileAction && (
                      <div className="border-t border-slate-100 p-3">
                        <Button
                          variant="soft"
                          size="sm"
                          className="w-full"
                          iconLeft={<Settings size={15} aria-hidden="true" />}
                          onClick={() => {
                            setShowProfilePopover(false);
                            onNavigate(profileAction.tab);
                          }}
                        >
                          {profileAction.label}
                        </Button>
                      </div>
                    )}
                  </div>
                )}
              </div>
              {role === 'volunteer' && (
                <button type="button" onClick={handleActionClick} className="round-action round-action-primary" aria-label={getActionLabel().replace(/^\+\s*/, '')} title={getActionLabel().replace(/^\+\s*/, '')}>
                  <Plus size={18} />
                </button>
              )}
            </div>
          </div>
        </header>

        {/* Main Content Area */}
        <main className={`dashboard-main ${dashboardClassFor(role)}`}>
          {currentTab.endsWith('dashboard') && !(isAdminRole(role) && (!adminWorkspaceReady || adminWorkspaceError)) && (
            <section className="kpi-grid" aria-label="Ringkasan metrik">
              {kpis.map(kpi => <article className="kpi-card" key={kpi.label}><span>{kpi.value}</span><p>{kpi.label}</p></article>)}
            </section>
          )}
          {isAdminRole(role) && adminWorkspaceError ? (
            <div role="alert" className="m-4 rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800">{adminWorkspaceError}</div>
          ) : children}
        </main>
        </div>
      </div>
    </div>
  );
};
