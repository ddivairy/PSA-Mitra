'use client';

import React, { useMemo } from 'react';
import { ShieldCheck, Eye, Layers, Lock, Smartphone, CheckCircle2, Target, Compass, Building2, FolderKanban, MapPinned, ArrowRight } from 'lucide-react';
import { useApp } from '@/src/context/AppContext';
import { Reveal } from './ui/Reveal';
import { Card } from '@/src/components/ui/Card';
import { CountUp } from '@/src/components/ui/CountUp';
import { Stepper } from '@/src/components/ui/Stepper';

const principles = [
  { title: 'Jelas & Terarah', desc: 'Pengguna memahami langkah berikutnya tanpa alur yang membingungkan.', icon: Eye },
  { title: 'Transparan', desc: 'Status pendaftaran dan pengajuan dapat dilacak dengan catatan tindak lanjut.', icon: CheckCircle2 },
  { title: 'Terstruktur', desc: 'Data akun, organisasi, program, dan pendaftar dipisahkan dengan rapi.', icon: Layers },
  { title: 'Aman', desc: 'Setiap peran hanya mengakses data sesuai kewenangannya.', icon: Lock },
  { title: 'Responsif', desc: 'Pengalaman tetap nyaman di ponsel, tablet, dan desktop.', icon: Smartphone },
  { title: 'Inklusif', desc: 'Antarmuka dirancang dengan kontras, label, dan navigasi yang dapat diakses.', icon: ShieldCheck },
];

const workflowSteps = [
  { label: 'Kurasi & Verifikasi', description: 'Pengajuan mitra dan program ditinjau admin PSA sebelum dipublikasikan.' },
  { label: 'Publikasi Program', description: 'Program yang disetujui tampil di katalog publik dengan informasi yang jelas.' },
  { label: 'Mobilisasi Relawan', description: 'Relawan mendaftar, mitra menilai kecocokan, admin memutuskan hasil.' },
  { label: 'Evaluasi & Dampak', description: 'Proses terdokumentasi untuk tindak lanjut, laporan, dan peningkatan program.' },
];

export const AboutPage: React.FC = () => {
  const { partners, programs } = useApp();

  const stats = useMemo(() => {
    const verifiedPartners = partners.filter(p => p.status === 'approved').length;
    const publishedPrograms = programs.filter(p => p.publishedStatus === 'published').length;
    const cities = new Set(
      programs
        .filter(p => p.publishedStatus === 'published' && p.city)
        .map(p => p.city!.trim().toLowerCase())
        .filter(Boolean),
    ).size;
    return [
      { value: verifiedPartners, label: 'Mitra terverifikasi', icon: Building2 },
      { value: publishedPrograms, label: 'Program dipublikasikan', icon: FolderKanban },
      { value: cities, label: 'Kota terjangkau', icon: MapPinned },
    ];
  }, [partners, programs]);

  return (
    <div className="pb-16 sm:pb-20">
      <section className="public-container pt-8 sm:pt-12">
        <Reveal className="public-surface-dark relative overflow-hidden rounded-[2rem] px-6 py-10 sm:px-10 sm:py-14 lg:py-16">
          <div className="public-grid-pattern absolute inset-0 opacity-20" aria-hidden="true" />
          <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-[rgba(45,110,174,0.28)] blur-3xl" aria-hidden="true" />
          <div className="absolute -bottom-20 left-1/3 h-48 w-48 rounded-full bg-[rgba(99,164,223,0.16)] blur-3xl" aria-hidden="true" />
          <div className="relative grid gap-8 lg:grid-cols-12 lg:items-end">
            <div className="max-w-3xl lg:col-span-8">
              <p className="public-eyebrow !text-[#9ec8eb] before:bg-[#9ec8eb]">Tentang PSA</p>
              <h1 className="mt-4 font-[family-name:var(--font-display)] text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-[3.4rem] lg:leading-[1.08]">
                Menghubungkan niat baik dengan tata kelola yang dapat dipercaya.
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-relaxed text-[#d5e4f0] sm:text-lg">
                PSA Partnership Platform adalah ruang kolaborasi resmi untuk relawan, organisasi mitra, dan program sosial. Kami merancang proses yang jelas agar setiap kontribusi bisa bergerak dengan aman dan berdampak.
              </p>
            </div>
            <div className="grid grid-cols-3 gap-3 lg:col-span-4">
              {stats.map((stat) => {
                const Icon = stat.icon;
                return (
                  <div key={stat.label} className="rounded-2xl border border-white/10 bg-white/[0.06] p-4 text-center backdrop-blur-sm">
                    <Icon size={18} className="mx-auto text-[#9ec8eb]" aria-hidden="true" />
                    <p className="mt-2 font-[family-name:var(--font-display)] text-2xl font-bold text-white sm:text-3xl">
                      <CountUp value={stat.value} />
                    </p>
                    <p className="mt-1 text-[11px] leading-snug text-[#c7dceb] sm:text-xs">{stat.label}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </Reveal>
      </section>

      <section className="public-container pt-10 sm:pt-14">
        <div className="grid gap-5 lg:grid-cols-2">
          <Reveal>
            <Card padding="lg" className="h-full">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--public-blue-soft)] text-[var(--public-blue)]"><Target size={22} aria-hidden="true" /></div>
              <h2 className="mt-5 font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight text-[var(--public-navy)]">Visi</h2>
              <p className="mt-3 text-sm leading-relaxed text-[var(--public-muted)] sm:text-base">
                Menjadi ekosistem kemitraan kerelawanan yang tepercaya di Indonesia, mempertemukan generasi muda dan institusi untuk mempercepat dampak sosial yang terukur.
              </p>
            </Card>
          </Reveal>
          <Reveal delay={0.05}>
            <Card padding="lg" className="h-full">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700"><Compass size={22} aria-hidden="true" /></div>
              <h2 className="mt-5 font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight text-[var(--public-navy)]">Misi</h2>
              <ul className="mt-3 space-y-3 text-sm leading-relaxed text-[var(--public-muted)] sm:text-base">
                {[
                  'Memfasilitasi program kerelawanan yang bermutu dan aman bagi pemuda Indonesia.',
                  'Membantu organisasi sosial, yayasan, dan CSR mengelola relawan secara transparan.',
                  'Mendokumentasikan proses kolaborasi untuk evaluasi dan peningkatan program.',
                ].map((item) => (
                  <li key={item} className="flex gap-3">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--public-blue)]" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </Card>
          </Reveal>
        </div>
      </section>

      <section className="public-container pt-16 sm:pt-20">
        <Reveal className="max-w-2xl">
          <p className="public-eyebrow">Prinsip produk</p>
          <h2 className="public-title mt-3 text-3xl sm:text-4xl">Standar yang menjaga platform tetap kredibel</h2>
          <p className="public-lead mt-3">Prinsip ini menjadi acuan saat kami merancang alur, tampilan, dan pengelolaan data di platform PSA.</p>
        </Reveal>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {principles.map((p, idx) => {
            const Icon = p.icon;
            return (
              <Reveal key={p.title} delay={idx * 0.04}>
                <Card interactive padding="md" className="h-full">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--public-blue-soft)] text-[var(--public-blue)]">
                    <Icon size={20} aria-hidden="true" />
                  </div>
                  <h3 className="mt-4 font-[family-name:var(--font-display)] text-lg font-bold tracking-tight text-[var(--public-navy)]">{p.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--public-muted)]">{p.desc}</p>
                </Card>
              </Reveal>
            );
          })}
        </div>
      </section>

      <section className="public-container pt-16 sm:pt-20">
        <Reveal className="mx-auto max-w-3xl text-center">
          <p className="public-eyebrow justify-center before:hidden">Cara kerja PSA</p>
          <h2 className="public-title mt-3 text-3xl sm:text-4xl">Alur kolaborasi yang dapat diikuti</h2>
          <p className="public-lead mt-3">Dari verifikasi hingga evaluasi, setiap tahap dirancang agar transparan bagi mitra, relawan, dan pengelola.</p>
        </Reveal>
        <Reveal className="mt-8" delay={0.05}>
          <Stepper steps={workflowSteps} current={-1} />
          <p className="mt-4 flex items-center justify-center gap-2 text-sm text-[var(--public-muted)]">
            <ArrowRight size={15} className="text-[var(--public-blue)]" aria-hidden="true" />
            Setiap tahap dicatat agar tindak lanjut dan dampak dapat ditelusuri.
          </p>
        </Reveal>
      </section>
    </div>
  );
};
