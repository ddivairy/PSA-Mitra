'use client';

import React from 'react';
import Link from 'next/link';
import { Building2, ArrowRight, ShieldCheck, FileText, Users, Sparkles, FileCheck2, ClipboardCheck } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PUBLIC_ROUTES, PORTAL_PATHS } from '../../lib/public-navigation';
import { Reveal } from './ui/Reveal';
import { Card } from '@/src/components/ui/Card';
import { Stepper } from '@/src/components/ui/Stepper';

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
  { label: 'Registrasi PIC', description: 'Perwakilan resmi mengisi data akun dan profil organisasi.' },
  { label: 'Lengkapi profil & berkas', description: 'Unggah dokumen legalitas dan informasi pendukung.' },
  { label: 'Peninjauan admin PSA', description: 'Pengajuan ditinjau: disetujui, perlu revisi, atau ditolak.' },
  { label: 'Ajukan program', description: 'Setelah disetujui, mitra dapat mengajukan proposal program.' },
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
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-[var(--public-muted)] sm:text-lg">
              Ajukan program sosial organisasi Anda untuk ditinjau PSA, dipublikasikan secara bertanggung jawab, dan dijangkau oleh calon relawan yang relevan.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href={role === 'partner' ? PORTAL_PATHS['part-dashboard'] : PUBLIC_ROUTES.registerPartner} className="public-btn-primary">
                <span>{role === 'partner' ? 'Buka Dashboard Mitra' : 'Ajukan Kemitraan'}</span>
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
                alt="Kolaborasi kemitraan organisasi dengan PSA"
                width={1200}
                height={900}
                className="relative aspect-[4/3] w-full rounded-[1.75rem] border border-[var(--public-line)] object-cover shadow-[0_24px_56px_-30px_rgba(11,34,56,0.45)]"
                loading="lazy"
                decoding="async"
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
              <Reveal key={b.title} delay={i * 0.04}>
                <Card interactive padding="md" className="h-full">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--public-blue-soft)] text-[var(--public-blue)] transition-transform duration-300 group-hover:scale-105">
                    <Icon size={20} aria-hidden="true" />
                  </div>
                  <h3 className="mt-4 font-[family-name:var(--font-display)] text-lg font-bold tracking-tight text-[var(--public-navy)]">{b.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--public-muted)]">{b.desc}</p>
                </Card>
              </Reveal>
            );
          })}
        </div>
      </section>

      <section className="public-container pt-16 sm:pt-20">
        <div className="grid gap-6 lg:grid-cols-12">
          <Reveal className="lg:col-span-7">
            <Card padding="lg" className="h-full">
              <p className="public-eyebrow">Kesiapan administrasi</p>
              <h2 className="mt-3 font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight text-[var(--public-navy)] sm:text-3xl">Dokumen persyaratan awal</h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--public-muted)]">Siapkan dokumen berikut agar proses peninjauan dapat berjalan lebih cepat dan jelas.</p>
              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                {requiredDocuments.map((doc) => (
                  <div key={doc.name} className="rounded-xl border border-[var(--public-line)] bg-[var(--public-surface-alt)] p-4 transition-colors duration-200 hover:border-[rgba(42,125,193,0.25)]">
                    <div className="flex items-start gap-3">
                      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-[var(--public-blue)] shadow-sm"><FileText size={16} aria-hidden="true" /></span>
                      <div>
                        <h3 className="text-sm font-bold text-[var(--public-navy)]">{doc.name}</h3>
                        <p className="mt-1 text-xs leading-relaxed text-[var(--public-muted)]">{doc.desc}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </Reveal>

          <Reveal className="lg:col-span-5" delay={0.05}>
            <div className="public-surface-dark h-full rounded-[1.75rem] p-6 sm:p-8">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#9ec8eb]">Alur kemitraan</p>
              <h2 className="mt-3 font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight text-white">Langkah yang transparan</h2>
              <p className="mt-2 text-sm leading-relaxed text-[#c7dceb]">Setiap tahap memiliki tindak lanjut yang dapat dipantau.</p>
              <ol className="mt-6 space-y-3" aria-label="Langkah kemitraan">
                {steps.map((s, i) => (
                  <li key={s.label} className="flex gap-4 rounded-xl border border-white/10 bg-white/[0.04] p-4">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[rgba(45,110,174,0.28)] font-[family-name:var(--font-display)] text-sm font-bold text-[#9ec8eb]" aria-hidden="true">{i + 1}</span>
                    <div>
                      <h3 className="font-semibold text-white">{s.label}</h3>
                      <p className="mt-1 text-sm leading-relaxed text-[#c7dceb]">{s.description}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="public-container pt-16 sm:pt-20">
        <Reveal className="public-surface-dark relative overflow-hidden rounded-[2rem] px-6 py-10 text-center sm:px-10 sm:py-12">
          <div className="public-grid-pattern absolute inset-0 opacity-15" aria-hidden="true" />
          <div className="relative mx-auto max-w-2xl">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 text-[#9ec8eb]"><ClipboardCheck size={24} aria-hidden="true" /></div>
            <h2 className="mt-5 font-[family-name:var(--font-display)] text-3xl font-bold tracking-tight text-white sm:text-4xl">Mulai langkah kolaborasi bersama PSA</h2>
            <p className="mt-3 text-base leading-relaxed text-[#cfe1ef]">Proses pengajuan dapat diselesaikan secara daring. Tim PSA akan meninjau dan menghubungi PIC Anda.</p>
            <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
              <Link href={PUBLIC_ROUTES.registerPartner} className="public-btn-primary !bg-white !text-[var(--public-navy)] hover:!bg-[#eaf3fb]">
                Ajukan Kemitraan
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <Link href={PUBLIC_ROUTES.partners} className="public-btn-secondary !border-white/25 !bg-transparent !text-white hover:!bg-white/10">Lihat mitra terverifikasi</Link>
            </div>
          </div>
        </Reveal>
      </section>
    </div>
  );
};
