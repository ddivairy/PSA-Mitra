'use client';

import React from 'react';
import { ShieldCheck, Eye, Layers, Lock, Smartphone, CheckCircle2, Target, Compass } from 'lucide-react';
import { Reveal } from './ui/Reveal';

const principles = [
  { title: 'Jelas & Terarah', desc: 'Pengguna memahami langkah berikutnya tanpa alur yang membingungkan.', icon: Eye },
  { title: 'Transparan', desc: 'Status pendaftaran dan pengajuan dapat dilacak dengan catatan tindak lanjut.', icon: CheckCircle2 },
  { title: 'Terstruktur', desc: 'Data akun, organisasi, program, dan pendaftar dipisahkan dengan rapi.', icon: Layers },
  { title: 'Aman', desc: 'Setiap peran hanya mengakses data sesuai kewenangannya.', icon: Lock },
  { title: 'Responsif', desc: 'Pengalaman tetap nyaman di ponsel, tablet, dan desktop.', icon: Smartphone },
  { title: 'Inklusif', desc: 'Antarmuka dirancang dengan kontras, label, dan navigasi yang dapat diakses.', icon: ShieldCheck },
];

export const AboutPage: React.FC = () => {
  return (
    <div className="pb-16 sm:pb-20">
      <section className="public-container pt-8 sm:pt-12">
        <Reveal className="public-surface-dark relative overflow-hidden rounded-[2rem] px-6 py-10 sm:px-10 sm:py-14">
          <div className="public-grid-pattern absolute inset-0 opacity-20" aria-hidden="true" />
          <div className="relative max-w-3xl">
            <p className="public-eyebrow !text-[#9ec8eb] before:bg-[#9ec8eb]">Tentang PSA</p>
            <h1 className="mt-4 font-[family-name:var(--font-display)] text-4xl font-bold tracking-tight text-white sm:text-5xl">
              Menghubungkan niat baik dengan tata kelola yang dapat dipercaya.
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-[#d5e4f0] sm:text-lg">
              PSA Partnership Platform adalah ruang kolaborasi resmi untuk relawan, organisasi mitra, dan program sosial. Kami merancang proses yang jelas agar setiap kontribusi bisa bergerak dengan aman dan berdampak.
            </p>
          </div>
        </Reveal>
      </section>

      <section className="public-container pt-10 sm:pt-14">
        <div className="grid gap-5 lg:grid-cols-2">
          <Reveal className="public-card p-6 sm:p-8">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--public-blue-soft)] text-[var(--public-blue)]"><Target size={22} aria-hidden="true" /></div>
            <h2 className="mt-5 font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight text-[var(--public-navy)]">Visi</h2>
            <p className="mt-3 text-sm leading-relaxed text-[#557086] sm:text-base">
              Menjadi ekosistem kemitraan kerelawanan yang tepercaya di Indonesia, mempertemukan generasi muda dan institusi untuk mempercepat dampak sosial yang terukur.
            </p>
          </Reveal>
          <Reveal className="public-card p-6 sm:p-8" delay={0.05}>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700"><Compass size={22} aria-hidden="true" /></div>
            <h2 className="mt-5 font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight text-[var(--public-navy)]">Misi</h2>
            <ul className="mt-3 space-y-3 text-sm leading-relaxed text-[#557086] sm:text-base">
              <li className="flex gap-3"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--public-blue)]" aria-hidden="true" />Memfasilitasi program kerelawanan yang bermutu dan aman bagi pemuda Indonesia.</li>
              <li className="flex gap-3"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--public-blue)]" aria-hidden="true" />Membantu organisasi sosial, yayasan, dan CSR mengelola relawan secara transparan.</li>
              <li className="flex gap-3"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--public-blue)]" aria-hidden="true" />Mendokumentasikan proses kolaborasi untuk evaluasi dan peningkatan program.</li>
            </ul>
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
              <Reveal key={p.title} delay={idx * 0.04} className="public-card public-card-interactive p-6">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#edf5fc] text-[var(--public-blue)]">
                  <Icon size={20} aria-hidden="true" />
                </div>
                <h3 className="mt-4 font-[family-name:var(--font-display)] text-lg font-bold tracking-tight text-[var(--public-navy)]">{p.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#557086]">{p.desc}</p>
              </Reveal>
            );
          })}
        </div>
      </section>
    </div>
  );
};
