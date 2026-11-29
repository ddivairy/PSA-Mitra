'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Menu, X, ArrowRight, User as UserIcon, Building2, ShieldCheck, LogOut, LogIn } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PUBLIC_NAV_ITEMS, PUBLIC_ROUTES, getPostLoginRedirect, isPublicNavActive } from '../../lib/public-navigation';
import { useAuthUI } from './AuthUIProvider';
import { useToast } from '../ui/Toast';

const psaLogo = '/images/2D PSA LOGO.png';

export const PublicNavbar: React.FC = () => {
  const router = useRouter();
  const pathname = usePathname();
  const { role, currentUser, logoutToPublic } = useApp();
  const { openAuth } = useAuthUI();
  const { toast } = useToast();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [indicator, setIndicator] = useState({ left: 0, width: 0, visible: false });
  const navRef = useRef<HTMLElement | null>(null);
  const itemRefs = useRef<Record<string, HTMLAnchorElement | null>>({});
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

  const updateIndicator = useCallback(() => {
    const nav = navRef.current;
    if (!nav) return;
    const active = PUBLIC_NAV_ITEMS.find((item) => isPublicNavActive(pathname, item.href));
    const el = active ? itemRefs.current[active.href] : null;
    if (!active || !el) {
      setIndicator((current) => ({ ...current, visible: false }));
      return;
    }
    const navRect = nav.getBoundingClientRect();
    const rect = el.getBoundingClientRect();
    setIndicator({ left: rect.left - navRect.left, width: rect.width, visible: true });
  }, [pathname]);

  useEffect(() => {
    updateIndicator();
    const nav = navRef.current;
    if (!nav) return;
    const observer = new ResizeObserver(updateIndicator);
    observer.observe(nav);
    window.addEventListener('resize', updateIndicator);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', updateIndicator);
    };
  }, [updateIndicator]);

  const getPortalLabel = () => {
    if (role === 'volunteer') return 'Portal Relawan';
    if (role === 'partner') return 'Portal Mitra';
    if (role === 'admin' || role === 'super_admin') return 'Admin Dashboard';
    if (role === 'magang' || role === 'staf_internal') return 'Hub';
    return 'Portal';
  };

  const enterPortal = () => {
    if (!volunteerPortalEnabled && role === 'volunteer') {
      toast({ tone: 'info', message: 'Portal Relawan sedang dinonaktifkan sementara.' });
      return;
    }
    router.push(getPostLoginRedirect(role));
  };

  const portalIcon = role === 'partner' ? <Building2 size={16} aria-hidden="true" /> : role === 'admin' ? <ShieldCheck size={16} aria-hidden="true" /> : <UserIcon size={16} aria-hidden="true" />;

  return (
    <header className="sticky top-0 z-50 px-3 pt-3 sm:px-5 lg:px-6">
      <div
        className={[
          'mx-auto w-full max-w-[1360px] rounded-2xl border transition-[background-color,border-color,box-shadow,backdrop-filter] duration-[var(--public-duration-base)] ease-[var(--public-ease-standard)]',
          isScrolled
            ? 'border-[#cfe0ec] bg-white/95 shadow-[0_10px_30px_rgba(11,34,56,0.08)] backdrop-blur-md'
            : 'border-[#dbe7f1]/80 bg-white/88 shadow-[0_4px_18px_rgba(11,34,56,0.04)] backdrop-blur-sm',
        ].join(' ')}
      >
        <div className={['flex items-center justify-between gap-4 px-4 sm:px-5 transition-[padding] duration-[var(--public-duration-base)] ease-[var(--public-ease-standard)]', isScrolled ? 'py-2.5' : 'py-3.5'].join(' ')}>
          <Link href={PUBLIC_ROUTES.home} className="group flex min-h-11 min-w-0 shrink-0 items-center gap-3 rounded-xl pr-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--public-focus)]">
            <div className={['flex shrink-0 items-center justify-center rounded-xl bg-[var(--public-navy)] shadow-sm transition-[width,height,background-color] duration-[var(--public-duration-base)] group-hover:bg-[var(--public-blue)]', isScrolled ? 'h-9 w-9' : 'h-10 w-10'].join(' ')}>
              <img src={psaLogo} alt="" className="h-full w-full object-contain p-0.5" />
            </div>
            <div className="min-w-0 max-w-[190px] sm:max-w-[220px]">
              <span className="block truncate whitespace-nowrap font-[family-name:var(--font-display)] text-sm font-bold tracking-tight text-[var(--public-navy)] sm:text-base">
                Partnership Platform
              </span>
              <span className={['block truncate whitespace-nowrap text-[11px] font-semibold tracking-[0.08em] text-[#557086] uppercase transition-[opacity,max-height] duration-[var(--public-duration-base)]', isScrolled ? 'max-h-0 overflow-hidden opacity-0 sm:max-h-5 sm:opacity-100' : 'max-h-5 opacity-100'].join(' ')}>
                Kemitraan & Relawan
              </span>
            </div>
          </Link>

          <nav ref={navRef} aria-label="Navigasi utama" className="relative hidden min-w-0 shrink items-center gap-0.5 xl:flex">
            {PUBLIC_NAV_ITEMS.map((link) => {
              const isActive = isPublicNavActive(pathname, link.href);
              return (
                <Link
                  key={link.href}
                  ref={(el) => { itemRefs.current[link.href] = el; }}
                  href={link.href}
                  aria-current={isActive ? 'page' : undefined}
                  className={['relative inline-flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-xl px-3 text-sm font-semibold transition-colors duration-[var(--public-duration-fast)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--public-focus)]', isActive ? 'text-[var(--public-navy)]' : 'text-[#35546a] hover:bg-slate-100 hover:text-[var(--public-navy)]'].join(' ')}
                >
                  {link.label}
                </Link>
              );
            })}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-1 h-[3px] rounded-full bg-[var(--public-blue)] transition-[transform,width,opacity] duration-[var(--public-duration-base)] ease-[var(--public-ease-emphasized)] motion-reduce:transition-none"
              style={{ width: indicator.width, transform: `translateX(${indicator.left}px)`, opacity: indicator.visible ? 1 : 0 }}
            />
          </nav>

          <div className="hidden shrink-0 items-center gap-2 xl:flex">
            {role !== 'public' && currentUser ? (
              <>
                <button type="button" onClick={enterPortal} className="public-btn-primary !min-h-11 !px-4 !py-2.5 !text-sm whitespace-nowrap">
                  {portalIcon}
                  <span className="whitespace-nowrap">Masuk ke {getPortalLabel()}</span>
                  <ArrowRight size={15} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={logoutToPublic}
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#cddce8] text-[#476276] transition-colors hover:bg-slate-100 hover:text-[var(--public-navy)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--public-focus)]"
                  aria-label="Keluar akun"
                  title="Keluar"
                >
                  <LogOut size={18} aria-hidden="true" />
                </button>
              </>
            ) : (
              <>
                <button type="button" onClick={() => openAuth('login')} className="inline-flex min-h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-xl px-3 text-sm font-semibold text-[#35546a] transition-colors hover:bg-slate-100 hover:text-[var(--public-navy)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--public-focus)]">
                  <LogIn size={16} aria-hidden="true" />
                  <span>Masuk</span>
                </button>
                <Link href={PUBLIC_ROUTES.registerVolunteer} className="public-btn-secondary !min-h-11 !px-4 !py-2.5 !text-sm whitespace-nowrap">
                  Daftar Relawan
                </Link>
                <Link href={PUBLIC_ROUTES.registerPartner} className="public-btn-primary !min-h-11 !px-4 !py-2.5 !text-sm whitespace-nowrap">
                  Daftar Mitra
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#cddce8] text-[var(--public-navy)] transition-colors hover:bg-slate-100 xl:hidden focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--public-focus)]"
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
                    className={['flex min-h-11 items-center rounded-xl px-4 text-sm font-semibold transition-colors', isActive ? 'bg-[var(--public-blue-soft)] text-[var(--public-navy)]' : 'text-[#35546a] hover:bg-slate-100'].join(' ')}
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
                  <button type="button" onClick={() => { openAuth('login'); setMobileMenuOpen(false); }} className="public-btn-secondary !w-full">
                    <LogIn size={16} aria-hidden="true" />
                    <span>Masuk</span>
                  </button>
                  <Link href={PUBLIC_ROUTES.registerVolunteer} onClick={() => setMobileMenuOpen(false)} className="public-btn-secondary !w-full">
                    Daftar Relawan
                  </Link>
                  <Link href={PUBLIC_ROUTES.registerPartner} onClick={() => setMobileMenuOpen(false)} className="public-btn-primary !w-full sm:col-span-2">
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