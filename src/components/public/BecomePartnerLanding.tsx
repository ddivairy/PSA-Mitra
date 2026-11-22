'use client';

import React from 'react';
import Link from 'next/link';
import { Building2, ArrowRight, ShieldCheck, FileText, Users, Sparkles, FileCheck2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PUBLIC_ROUTES, PORTAL_PATHS } from '../../lib/public-navigation';
import { Reveal } from './ui/Reveal';

const benefits = [
  { title: 'Jangkau relawan yang relevan', desc: 'Program yang disetujui PSA dapat ditemukan calon relawan melalui katalog publik.', icon: Users },
  { title: 'Verifikasi & standar aman', desc: 'Pengajuan organisasi dan proposal ditinjau admin sebelum dipublikasikan.', icon: ShieldCheck },
  { title: 'Kelola dari satu workspace', desc: 'Pantau proposal, pendaftar, dan rekomendasi awal dari dashboard mitra.', icon: FileCheck2 },
  { title: 'Kredibilitas kolaborasi', desc: 'Tampil di direktori mitra terverifikasi dan kanal resmi PSA.', icon: Sparkles },
];

const requiredDocuments = [
  { name: 'Legalitas badan usaha / yayasan', desc: 'Akta pendirian, SK Kemenkumham, NIB, atau dokumen legalitas setara.' },
  { name: 'Profil lembaga / organisasi', desc: 'Ringkasan visi misi, portofolio kegiatan, dan susunan pengurus.' },
  { name: 'Surat komitmen kemitraan', desc: 'Surat resmi penugasan atau komitmen dari perwakilan pimpinan.' },
  { name: 'Identitas & penugasan PIC', desc: 'Kontak dan identitas narahubung resmi organisasi.' },
];

const steps = [
  { no: '01', title: 'Registrasi PIC', desc: 'Perwakilan resmi mengisi data akun dan organisasi.' },
  { no: '02', title: 'Lengkapi profil & berkas', desc: 'Unggah dokumen legalitas dan informasi pendukung.' },
  { no: '03', title: 'Peninjauan admin PSA', desc: 'Pengajuan ditinjau: disetujui, perlu revisi, atau ditolak.' },
  { no: '04', title: 'Ajukan program', desc: 'Setelah disetujui, mitra dapat mengajukan proposal program.' },
];

export const BecomePartnerLanding: React.FC = () => {
  const { role } = useApp();

  return (
    <div className="pb-16 sm:pb-20">
      <section className="public-container pt-8 sm:pt-12">
        <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-10">
          <Reveal className="lg:col-span-6">
            <p className="public-eyebrow">Kemitraan strategis</p>
            <h1 className="mt-4 font-[family-name:var(--font-display)] text-4xl font-bold tracking-tight text-[var(--public-navy)] sm:text-5xl lg:text-[3.4rem] lg:leading-[1.08]">
              Perluas dampak sosial organisasi Anda bersama PSA
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-[#476276] sm:text-lg">
              Ajukan program sosial organisasi Anda untuk ditinjau PSA, dipublikasikan secara bertanggung jawab, dan dijangkau oleh calon relawan yang relevan.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href={role === 'partner' ? PORTAL_PATHS['part-dashboard'] : PUBLIC_ROUTES.registerPartner} className="public-btn-primary">
                <span>{role === 'partner' ? 'Buka Dashboard Mitra' : 'Ajukan Kemitraan Baru'}</span>
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <Link href={PUBLIC_ROUTES.partners} className="public-btn-secondary">Lihat direktori mitra</Link>
            </div>
          </Reveal>

          <Reveal className="lg:col-span-6" delay={0.06}>
            <div className="relative">
              <div className="absolute -inset-3 rounded-[2rem] bg-[linear-gradient(145deg,rgba(45,110,174,0.12),rgba(11,34,56,0.04))]" aria-hidden="true" />
              <img
                src="/images/partner_collaboration_handshake_1791874040258.jpg"
                alt="Pertemuan kolaborasi antara tim PSA dan mitra organisasi"
                className="relative aspect-[4/3] w-full rounded-[1.75rem] border border-[#d7e4ee] object-cover shadow-[0_24px_56px_-30px_rgba(11,34,56,0.45)]"
              />
            </div>
          </Reveal>
        </div>
      </section>

      <section className="public-container pt-16 sm:pt-20">
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="public-eyebrow justify-center before:hidden">Nilai kemitraan</p>
          <h2 className="public-title mt-3 text-3xl sm:text-4xl">Mengapa bermitra dengan PSA</h2>
          <p className="public-lead mt-3">Proses yang jelas, publikasi yang kredibel, dan alur pengelolaan yang dapat dipantau.</p>
        </Reveal>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {benefits.map((b, i) => {
            const Icon = b.icon;
            return (
              <Reveal key={b.title} delay={i * 0.04} className="public-card public-card-interactive p-6">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--public-blue-soft)] text-[var(--public-blue)]">
                  <Icon size={20} aria-hidden="true" />
                </div>
                <h3 className="mt-4 font-[family-name:var(--font-display)] text-lg font-bold tracking-tight text-[var(--public-navy)]">{b.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#557086]">{b.desc}</p>
              </Reveal>
            );
          })}
        </div>
      </section>

      <section className="public-container pt-16 sm:pt-20">
        <div className="grid gap-6 lg:grid-cols-12">
          <Reveal className="public-card p-6 sm:p-8 lg:col-span-7">
            <p className="public-eyebrow">Kesiapan administrasi</p>
            <h2 className="mt-3 font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight text-[var(--public-navy)] sm:text-3xl">Dokumen persyaratan awal</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#557086]">Siapkan dokumen berikut agar proses peninjauan dapat berjalan lebih cepat dan jelas.</p>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {requiredDocuments.map((doc) => (
                <div key={doc.name} className="rounded-xl border border-[#d7e4ee] bg-[#f7fbff] p-4">
                  <div className="flex items-start gap-3">
                    <FileText size={18} className="mt-0.5 shrink-0 text-[var(--public-blue)]" aria-hidden="true" />
                    <div>
                      <h3 className="text-sm font-bold text-[var(--public-navy)]">{doc.name}</h3>
                      <p className="mt-1 text-xs leading-relaxed text-[#557086]">{doc.desc}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </Reveal>

          <Reveal className="public-surface-dark rounded-[1.75rem] p-6 sm:p-8 lg:col-span-5" delay={0.05}>
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#9ec8eb]">Alur kemitraan</p>
            <h2 className="mt-3 font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight text-white">Langkah yang transparan</h2>
            <ol className="mt-6 space-y-4">
              {steps.map((s) => (
                <li key={s.no} className="flex gap-4 rounded-xl border border-white/10 bg-white/[0.04] p-4">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#2d6eae]/25 font-[family-name:var(--font-display)] text-sm font-bold text-[#9ec8eb]">{s.no}</span>
                  <div>
                    <h3 className="font-semibold text-white">{s.title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-[#c7dceb]">{s.desc}</p>
                  </div>
                </li>
              ))}
            </ol>
          </Reveal>
        </div>
      </section>

      <section className="public-container pt-16 sm:pt-20">
        <Reveal className="public-surface-dark relative overflow-hidden rounded-[2rem] px-6 py-10 text-center sm:px-10 sm:py-12">
          <div className="public-grid-pattern absolute inset-0 opacity-15" aria-hidden="true" />
          <div className="relative mx-auto max-w-2xl">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 text-[#9ec8eb]"><Building2 size={24} aria-hidden="true" /></div>
            <h2 className="mt-5 font-[family-name:var(--font-display)] text-3xl font-bold tracking-tight text-white sm:text-4xl">Mulai langkah kolaborasi bersama PSA</h2>
            <p className="mt-3 text-base leading-relaxed text-[#cfe1ef]">Proses pengajuan dapat diselesaikan secara daring. Tim PSA akan meninjau dan menghubungi PIC Anda.</p>
            <div className="mt-7">
              <Link href={PUBLIC_ROUTES.registerPartner} className="public-btn-primary !bg-white !text-[var(--public-navy)] hover:!bg-[#eaf3fb]">
                Mulai Pendaftaran Kemitraan
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </Reveal>
      </section>
    </div>
  );
};
