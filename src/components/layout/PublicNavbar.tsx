'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Menu, X, ArrowRight, User as UserIcon, Building2, ShieldCheck, LogOut } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PUBLIC_NAV_ITEMS, PUBLIC_ROUTES, PORTAL_PATHS, dashboardTabForRole, isPublicNavActive } from '../../lib/public-navigation';

const psaLogo = '/images/2D PSA LOGO.png';

export const PublicNavbar: React.FC = () => {
  const router = useRouter();
  const pathname = usePathname();
  const { role, currentUser, logoutToPublic } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const volunteerPortalEnabled = process.env.NEXT_PUBLIC_PORTAL_VOLUNTEER_ENABLED === 'true';

  useEffect(() => {
    const updateScrollState = () => setIsScrolled(window.scrollY > 12);
    updateScrollState();
    window.addEventListener('scroll', updateScrollState, { passive: true });
    return () => window.removeEventListener('scroll', updateScrollState);
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  const getPortalLabel = () => {
    if (role === 'volunteer') return 'Portal Relawan';
    if (role === 'partner') return 'Portal Mitra';
    if (role === 'admin') return 'Admin Dashboard';
    return 'Portal';
  };

  const enterPortal = () => {
    if (!volunteerPortalEnabled && role === 'volunteer') {
      window.alert('Portal Relawan sedang dinonaktifkan sementara.');
      return;
    }
    const tab = dashboardTabForRole(role);
    if (tab) router.push(PORTAL_PATHS[tab]);
  };

  const portalIcon = role === 'partner' ? <Building2 size={16} aria-hidden="true" /> : role === 'admin' ? <ShieldCheck size={16} aria-hidden="true" /> : <UserIcon size={16} aria-hidden="true" />;

  return (
    <header className="sticky top-0 z-50 px-3 pt-3 sm:px-5 lg:px-6">
      <div
        className={`mx-auto w-full max-w-[1240px] rounded-2xl border transition-all duration-300 ${
          isScrolled
            ? 'border-[#d5e3ef] bg-white/92 shadow-[0_10px_30px_rgba(11,34,56,0.08)] backdrop-blur-md'
            : 'border-[#dbe7f1]/80 bg-white/86 shadow-[0_4px_18px_rgba(11,34,56,0.04)] backdrop-blur-sm'
        }`}
      >
        <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-5">
          <Link href={PUBLIC_ROUTES.home} className="group flex min-h-11 items-center gap-3 rounded-xl pr-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--public-navy)] shadow-sm transition-colors group-hover:bg-[var(--public-blue)]">
              <img src={psaLogo} alt="" className="h-full w-full object-contain p-0.5" />
            </div>
            <div className="min-w-0">
              <span className="block font-[family-name:var(--font-display)] text-sm font-bold tracking-tight text-[var(--public-navy)] sm:text-base">
                Partnership Platform
              </span>
              <span className="block text-[11px] font-semibold tracking-[0.08em] text-[#557086] uppercase">
                Kemitraan & Relawan
              </span>
            </div>
          </Link>

          <nav aria-label="Navigasi utama" className="hidden items-center gap-1 xl:flex">
            {PUBLIC_NAV_ITEMS.map((link) => {
              const isActive = isPublicNavActive(pathname, link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={isActive ? 'page' : undefined}
                  className={`inline-flex min-h-11 items-center rounded-xl px-3.5 text-sm font-semibold transition-colors ${
                    isActive
                      ? 'bg-[var(--public-blue-soft)] text-[var(--public-navy)]'
                      : 'text-[#35546a] hover:bg-slate-100 hover:text-[var(--public-navy)]'
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          <div className="hidden items-center gap-2 xl:flex">
            {role !== 'public' && currentUser ? (
              <>
                <button type="button" onClick={enterPortal} className="public-btn-primary !min-h-11 !px-4 !py-2.5 !text-sm">
                  {portalIcon}
                  <span>Masuk ke {getPortalLabel()}</span>
                  <ArrowRight size={15} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={logoutToPublic}
                  className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#cddce8] text-[#476276] transition-colors hover:bg-slate-100 hover:text-[var(--public-navy)]"
                  aria-label="Keluar akun"
                  title="Keluar"
                >
                  <LogOut size={18} aria-hidden="true" />
                </button>
              </>
            ) : (
              <>
                <Link href={PUBLIC_ROUTES.registerVolunteer} className="public-btn-secondary !min-h-11 !px-4 !py-2.5 !text-sm">
                  Daftar Relawan
                </Link>
                <Link href={PUBLIC_ROUTES.registerPartner} className="public-btn-primary !min-h-11 !px-4 !py-2.5 !text-sm">
                  Daftar Mitra
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#cddce8] text-[var(--public-navy)] transition-colors hover:bg-slate-100 xl:hidden"
            aria-label={mobileMenuOpen ? 'Tutup menu' : 'Buka menu'}
            aria-expanded={mobileMenuOpen}
            aria-controls="public-mobile-nav"
          >
            {mobileMenuOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div id="public-mobile-nav" className="border-t border-[#dce8f1] px-4 py-4 xl:hidden">
            <nav aria-label="Navigasi mobile" className="space-y-1">
              {PUBLIC_NAV_ITEMS.map((link) => {
                const isActive = isPublicNavActive(pathname, link.href);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex min-h-11 items-center rounded-xl px-4 text-sm font-semibold transition-colors ${
                      isActive ? 'bg-[var(--public-blue-soft)] text-[var(--public-navy)]' : 'text-[#35546a] hover:bg-slate-100'
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </nav>

            <div className="mt-4 grid gap-2 border-t border-[#dce8f1] pt-4 sm:grid-cols-2">
              {role !== 'public' && currentUser ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      enterPortal();
                      setMobileMenuOpen(false);
                    }}
                    className="public-btn-primary !w-full"
                  >
                    {portalIcon}
                    <span>Masuk ke {getPortalLabel()}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      logoutToPublic();
                      setMobileMenuOpen(false);
                    }}
                    className="public-btn-secondary !w-full"
                  >
                    <LogOut size={16} aria-hidden="true" />
                    <span>Keluar Akun</span>
                  </button>
                </>
              ) : (
                <>
                  <Link href={PUBLIC_ROUTES.registerVolunteer} onClick={() => setMobileMenuOpen(false)} className="public-btn-secondary !w-full">
                    Daftar Relawan
                  </Link>
                  <Link href={PUBLIC_ROUTES.registerPartner} onClick={() => setMobileMenuOpen(false)} className="public-btn-primary !w-full">
                    Daftar Mitra
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
};
