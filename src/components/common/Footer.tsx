'use client';

import React from 'react';
import Link from 'next/link';
import { Mail, Phone, MapPin, ShieldCheck, ArrowUpRight, ArrowUp } from 'lucide-react';
import { PUBLIC_ROUTES } from '../../lib/public-navigation';

const psaLogo = '/images/2D PSA LOGO.png';

export const Footer: React.FC = () => {
  const volunteerPortalEnabled = process.env.NEXT_PUBLIC_PORTAL_VOLUNTEER_ENABLED === 'true';

  const backToTop = () => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
  };

  return (
    <footer className="mt-8 border-t border-[var(--public-line)] bg-[#f9fcff] text-[#476276]">
      <div className="public-container py-14 lg:py-16">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-8">
          <div className="space-y-5 lg:col-span-4">
            <Link href={PUBLIC_ROUTES.home} className="inline-flex items-center gap-3 rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--public-focus)]">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--public-navy)]">
                <img src={psaLogo} alt="" className="h-full w-full object-contain p-0.5" />
              </div>
              <div>
                <span className="block font-[family-name:var(--font-display)] text-lg font-bold tracking-tight text-[var(--public-navy)]">
                  PSA Partnership Platform
                </span>
                <span className="text-xs font-medium text-[#5c7487]">Kemitraan & relawan untuk dampak sosial</span>
              </div>
            </Link>
            <p className="max-w-sm text-sm leading-relaxed">
              Ruang kolaborasi resmi PSA untuk menghubungkan relawan, organisasi mitra, dan program sosial yang dikelola dengan transparan.
            </p>
            <div className="space-y-2 text-sm">
              <div className="flex items-start gap-3">
                <MapPin size={16} className="mt-0.5 shrink-0 text-[var(--public-blue)]" aria-hidden="true" />
                <span>Gedung Kemitraan PSA, Jl. Rasuna Said Kav. B-12, Jakarta Selatan</span>
              </div>
              <a href="mailto:kemitraan@psa-platform.org" className="flex min-h-11 items-center gap-3 rounded-lg hover:text-[var(--public-blue)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--public-focus)]">
                <Mail size={16} className="shrink-0 text-[var(--public-blue)]" aria-hidden="true" />
                <span>kemitraan@psa-platform.org</span>
              </a>
              <div className="flex items-start gap-3">
                <Phone size={16} className="mt-0.5 shrink-0 text-[var(--public-blue)]" aria-hidden="true" />
                <span>(021) 7890-2134 / WhatsApp: 0812-9876-5432</span>
              </div>
            </div>
          </div>

          <div className="grid gap-8 sm:grid-cols-3 lg:col-span-8">
            <div>
              <h2 className="font-[family-name:var(--font-display)] text-sm font-bold tracking-tight text-[var(--public-navy)]">Untuk Relawan</h2>
              <ul className="mt-4 space-y-1 text-sm">
                <li><Link href={PUBLIC_ROUTES.programs} className="inline-flex min-h-11 items-center hover:text-[var(--public-blue)]">Eksplorasi Program</Link></li>
                <li><Link href={PUBLIC_ROUTES.registerVolunteer} className="inline-flex min-h-11 items-center hover:text-[var(--public-blue)]">Daftar Relawan</Link></li>
                {volunteerPortalEnabled && <li><Link href="/relawan/dashboard" className="inline-flex min-h-11 items-center hover:text-[var(--public-blue)]">Portal Relawan</Link></li>}
                <li><Link href={PUBLIC_ROUTES.about} className="inline-flex min-h-11 items-center hover:text-[var(--public-blue)]">Tentang PSA</Link></li>
              </ul>
            </div>

            <div>
              <h2 className="font-[family-name:var(--font-display)] text-sm font-bold tracking-tight text-[var(--public-navy)]">Untuk Mitra</h2>
              <ul className="mt-4 space-y-1 text-sm">
                <li><Link href={PUBLIC_ROUTES.becomePartner} className="inline-flex min-h-11 items-center hover:text-[var(--public-blue)]">Mengapa Bermitra</Link></li>
                <li><Link href={PUBLIC_ROUTES.registerPartner} className="inline-flex min-h-11 items-center hover:text-[var(--public-blue)]">Ajukan Kemitraan</Link></li>
                <li><Link href={PUBLIC_ROUTES.partners} className="inline-flex min-h-11 items-center hover:text-[var(--public-blue)]">Direktori Mitra</Link></li>
                <li><Link href={PUBLIC_ROUTES.programs} className="inline-flex min-h-11 items-center hover:text-[var(--public-blue)]">Program Kolaborasi</Link></li>
              </ul>
            </div>

            <div>
              <h2 className="font-[family-name:var(--font-display)] text-sm font-bold tracking-tight text-[var(--public-navy)]">Tata Kelola</h2>
              <ul className="mt-4 space-y-1 text-sm">
                <li><Link href={PUBLIC_ROUTES.about} className="inline-flex min-h-11 items-center hover:text-[var(--public-blue)]">Prinsip Platform</Link></li>
                <li><span className="inline-flex min-h-11 items-center text-[var(--public-muted)]">Kode Etik Relawan <span className="ml-1 text-xs font-normal">(Segera hadir)</span></span></li>
                <li><Link href={PUBLIC_ROUTES.legalPrivacy} className="inline-flex min-h-11 items-center hover:text-[var(--public-blue)]">Kebijakan Privasi Data</Link></li>
                <li><Link href={PUBLIC_ROUTES.legalTerms} className="inline-flex min-h-11 items-center hover:text-[var(--public-blue)]">Ketentuan Penggunaan</Link></li>
                <li><span className="inline-flex min-h-11 items-center text-[var(--public-muted)]">Standar Keselamatan Kerja <span className="ml-1 text-xs font-normal">(Segera hadir)</span></span></li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-4 border-t border-[var(--public-line)] pt-6 text-sm sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <p>&copy; 2026 PSA Partnership Platform. Seluruh hak cipta dilindungi.</p>
            <p className="inline-flex items-center gap-2 font-medium text-[var(--public-navy)]">
              <ShieldCheck size={16} className="text-emerald-600" aria-hidden="true" />
              Kemitraan terverifikasi oleh PSA
            </p>
          </div>
          <button
            type="button"
            onClick={backToTop}
            className="inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-xl border border-[var(--public-line-strong)] bg-white px-4 py-2.5 text-sm font-semibold text-[var(--public-navy)] transition-colors hover:bg-[var(--public-surface-alt)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--public-focus)] sm:self-auto"
          >
            <ArrowUp size={16} aria-hidden="true" />
            <span>Kembali ke atas</span>
          </button>
        </div>
      </div>
    </footer>
  );
};