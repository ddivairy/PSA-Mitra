'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Calendar, MapPin, Users, Building2, ChevronRight, ShieldCheck, Compass, FileCheck2, HeartHandshake, Sparkles } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PUBLIC_ROUTES } from '../../lib/public-navigation';
import { Reveal } from './ui/Reveal';
import { ProgramPointsSlot } from './ui/ProgramPointsSlot';
import { getCategoryStyle } from './ui/category';
import { CountUp } from '../ui/CountUp';
import { BannerCarousel } from './BannerCarousel';
import { HOME_BANNERS } from '../../data/banners';

const faqs = [
  {
    q: 'Apakah mengirim pendaftaran otomatis membuat saya diterima sebagai relawan atau mitra?',
    a: 'Tidak. Admin PSA meninjau pendaftaran relawan dan pengajuan organisasi. Akun portal mitra baru dibuat setelah pengajuan disetujui.',
  },
  {
    q: 'Bagaimana alur persetujuan untuk organisasi mitra baru?',
    a: 'Organisasi mengisi profil perwakilan dan dokumen pendukung. Admin PSA meninjau kelengkapan berkas dan dapat menyetujui, meminta revisi dengan catatan perbaikan, atau menolak.',
  },
  {
    q: 'Apakah ada biaya untuk menjadi relawan atau mitra di PSA?',
    a: 'Seluruh pendaftaran relawan dan pengajuan kemitraan program dampak sosial di platform PSA gratis.',
  },
  {
    q: 'Apakah saya bisa mendaftar lebih dari satu program sekaligus?',
    a: 'Bisa, selama jadwal pelaksanaan program tidak bertabrakan dan Anda memiliki ketersediaan waktu untuk mengikuti kegiatan secara penuh.',
  },
];

export const PublicLanding: React.FC = () => {
  const { programs, partners } = useApp();
  const [activeFaq, setActiveFaq] = useState<number | null>(0);

  const publishedPrograms = programs.filter((p) => p.publishedStatus === 'published').slice(0, 3);
  const openProgramCount = programs.filter((p) => p.publishedStatus === 'published').length;
  const verifiedPartnerCount = partners.filter((partner) => partner.status === 'approved').length;
  const provinceCount = new Set([...programs, ...partners].map((item) => item.province).filter(Boolean)).size;

  const stats = [
    { value: openProgramCount, label: 'Program terbuka', note: 'Siap diikuti relawan' },
    { value: verifiedPartnerCount, label: 'Mitra terverifikasi', note: 'Telah ditinjau PSA' },
    { value: provinceCount, label: 'Provinsi jangkauan', note: 'Jejaring lintas daerah' },
  ];

  return (
    <div className="pb-16 sm:pb-20">
      <section className="relative overflow-hidden px-3 pt-4 sm:px-5 lg:px-6">
        <div className="public-surface-dark relative mx-auto max-w-[1240px] overflow-hidden rounded-[2rem] px-5 py-10 sm:px-8 sm:py-14 lg:px-12 lg:py-16">
          <div className="public-grid-pattern absolute inset-0 opacity-30" aria-hidden="true" />
          <div className="absolute -right-20 -top-24 h-72 w-72 rounded-full bg-[#3479c5]/25 blur-3xl" aria-hidden="true" />
          <div className="absolute -bottom-16 left-10 h-56 w-56 rounded-full bg-[#7ec0ff]/15 blur-3xl" aria-hidden="true" />

          <div className="relative grid gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7">
              <Reveal>
                <p className="public-eyebrow !text-[#9ec8eb] before:bg-[#9ec8eb]">Platform resmi PSA</p>
              </Reveal>
              <Reveal delay={0.04}>
                <h1 className="mt-5 max-w-3xl font-[family-name:var(--font-display)] text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-[3.6rem] lg:leading-[1.05]">
                  Tempat relawan dan mitra bergerak bersama untuk dampak nyata.
                </h1>
              </Reveal>
              <Reveal delay={0.08}>
                <p className="mt-5 max-w-2xl text-base leading-relaxed text-[#d5e4f0] sm:text-lg">
                  Jelajahi program sosial terverifikasi, daftar sebagai relawan, atau ajukan kemitraan organisasi melalui alur yang jelas dan transparan.
                </p>
              </Reveal>
              <Reveal delay={0.12}>
                <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                  <Link href={PUBLIC_ROUTES.programs} className="public-btn-primary w-full !bg-white !text-[var(--public-navy)] !shadow-none hover:!bg-[#eef6ff] sm:w-auto">
                    Jelajahi Program
                    <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                  <Link href={PUBLIC_ROUTES.registerVolunteer} className="public-btn-ghost w-full sm:w-auto">
                    Daftar Relawan
                  </Link>
                  <Link href={PUBLIC_ROUTES.registerPartner} className="public-btn-ghost w-full sm:w-auto">
                    Ajukan Kemitraan
                  </Link>
                </div>
              </Reveal>
              <Reveal delay={0.16}>
                <div className="mt-10 grid grid-cols-3 gap-2 sm:gap-3">
                  {stats.map((stat) => (
                    <div key={stat.label} className="rounded-2xl border border-white/12 bg-white/6 px-3 py-3 backdrop-blur-sm sm:px-4 sm:py-4">
                      <div className="font-[family-name:var(--font-display)] text-2xl font-bold text-white sm:text-3xl">
                        <CountUp value={stat.value} />
                      </div>
                      <div className="mt-1 text-[11px] font-semibold leading-snug text-[#e4eff8] sm:text-sm">{stat.label}</div>
                      <div className="hidden text-xs text-[#adc5d8] sm:block">{stat.note}</div>
                    </div>
                  ))}
                </div>
              </Reveal>
            </div>

            <Reveal className="lg:col-span-5" delay={0.1}>
              <div className="relative">
                <div className="absolute -inset-3 rounded-[2rem] border border-white/10" aria-hidden="true" />
                <div className="relative overflow-hidden rounded-[1.75rem] border border-white/15 bg-white/10 shadow-2xl">
                  <img
                    src="/images/hero_volunteer_community_1791874040463.jpg"
                    alt="Relawan berkolaborasi dalam kegiatan sosial komunitas"
                    className="h-[320px] w-full object-cover sm:h-[420px]"
                    loading="eager"
                    fetchPriority="high"
                    decoding="async"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#071827]/95 via-[#071827]/72 to-transparent p-5 sm:p-6" aria-hidden="true" />
                  <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6">
                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#cbe5f7]">
                      <ShieldCheck size={14} aria-hidden="true" />
                      <span>Alur terverifikasi PSA</span>
                    </div>
                    <p className="mt-2 max-w-sm text-sm leading-relaxed text-white">
                      Setiap program memiliki penanggung jawab, status publik, dan proses pendaftaran yang dapat dipantau.
                    </p>
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      <BannerCarousel slides={HOME_BANNERS} />

      <section className="public-container pt-16 sm:pt-20">
        <Reveal className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="public-eyebrow">Program unggulan</p>
            <h2 className="public-title mt-3 text-3xl sm:text-4xl">Kesempatan kontribusi yang sedang terbuka</h2>
            <p className="public-lead mt-3">Pilih program yang sesuai minat, lokasi, dan waktu Anda. Semua program di bawah ini sudah dipublikasikan oleh mitra terverifikasi.</p>
          </div>
          <Link href={PUBLIC_ROUTES.programs} className="public-btn-secondary !w-full sm:!w-auto">
            Lihat semua program
            <ChevronRight size={16} aria-hidden="true" />
          </Link>
        </Reveal>

        <div className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {publishedPrograms.map((prog, index) => {
            const style = getCategoryStyle(prog.category);
            const CategoryIcon = style.Icon;
            return (
              <Reveal key={prog.id} delay={index * 0.05}>
                <Link href={`/program/${encodeURIComponent(prog.id)}`} className="public-card public-card-interactive group flex h-full flex-col overflow-hidden">
                  <div className="relative aspect-[16/10] overflow-hidden bg-slate-100">
                    <img src={prog.image} alt={prog.title} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" loading="lazy" />
                    <div className="absolute left-4 top-4 flex flex-wrap gap-2">
                      <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${style.chip}`}>
                        <CategoryIcon size={13} aria-hidden="true" />
                        {prog.category}
                      </span>
                    </div>
                    <ProgramPointsSlot className="absolute right-4 top-4" />
                  </div>
                  <div className="flex flex-1 flex-col p-5 sm:p-6">
                    <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[#5c7487]">{prog.partnerName}</p>
                    <h3 className="mt-2 font-[family-name:var(--font-display)] text-xl font-bold tracking-tight text-[var(--public-navy)] group-hover:text-[var(--public-blue)]">
                      {prog.title}
                    </h3>
                    <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-[#557086]">{prog.summary}</p>
                    <div className="mt-5 space-y-2 text-sm text-[#4e6578]">
                      <div className="flex items-center gap-2"><MapPin size={15} className="text-[var(--public-blue)]" aria-hidden="true" /><span className="truncate">{prog.city ? `${prog.city}, ${prog.province}` : 'Daring / fleksibel'}</span></div>
                      <div className="flex items-center gap-2"><Calendar size={15} className="text-[var(--public-blue)]" aria-hidden="true" /><span>Mulai {prog.startDate}</span></div>
                      <div className="flex items-center gap-2"><Users size={15} className="text-[var(--public-blue)]" aria-hidden="true" /><span>{prog.enrolledCount} / {prog.targetQuota > 0 ? prog.targetQuota : 'Terbuka'} relawan</span></div>
                    </div>
                    <div className="mt-5 flex items-center justify-between border-t border-[#dce8f1] pt-4 text-sm font-semibold text-[var(--public-blue)]">
                      <span>Lihat detail program</span>
                      <ArrowRight size={16} aria-hidden="true" className="transition-transform group-hover:translate-x-1" />
                    </div>
                  </div>
                </Link>
              </Reveal>
            );
          })}
        </div>
      </section>

      <section className="public-container pt-16 sm:pt-20">
        <Reveal className="max-w-2xl">
          <p className="public-eyebrow">Cara bergabung</p>
          <h2 className="public-title mt-3 text-3xl sm:text-4xl">Alur yang jelas untuk relawan dan mitra</h2>
          <p className="public-lead mt-3">Setiap jalur punya proses sendiri agar review, keputusan, dan tindak lanjut tetap transparan.</p>
        </Reveal>
        <div className="mt-8 grid gap-5 lg:grid-cols-2">
          <Reveal className="public-card p-6 sm:p-7">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--public-blue-soft)] text-[var(--public-blue)]"><HeartHandshake size={22} aria-hidden="true" /></div>
              <div>
                <h3 className="font-[family-name:var(--font-display)] text-xl font-bold text-[var(--public-navy)]">Jalur Relawan</h3>
                <p className="text-sm text-[#557086]">Dari eksplorasi program sampai tindak lanjut admin.</p>
              </div>
            </div>
            <ol className="mt-6 space-y-4">
              {[
                ['Eksplorasi program', 'Temukan kegiatan yang sesuai minat, domisili, dan jadwal.'],
                ['Kirim pendaftaran', 'Isi formulir pendaftaran langsung dari halaman program atau daftar relawan.'],
                ['Proses seleksi', 'Admin PSA meninjau pendaftaran dan dapat menghubungi Anda.'],
                ['Terima tindak lanjut', 'Pantau pembaruan melalui email/WhatsApp dari tim PSA.'],
              ].map(([title, desc], i) => (
                <li key={title} className="flex gap-4">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--public-navy)] font-[family-name:var(--font-display)] text-sm font-bold text-white">{i + 1}</span>
                  <div>
                    <p className="font-semibold text-[var(--public-navy)]">{title}</p>
                    <p className="text-sm leading-relaxed text-[#557086]">{desc}</p>
                  </div>
                </li>
              ))}
            </ol>
            <Link href={PUBLIC_ROUTES.registerVolunteer} className="public-btn-primary mt-7 !w-full sm:!w-auto">Mulai daftar relawan</Link>
          </Reveal>

          <Reveal className="public-card p-6 sm:p-7" delay={0.06}>
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700"><Building2 size={22} aria-hidden="true" /></div>
              <div>
                <h3 className="font-[family-name:var(--font-display)] text-xl font-bold text-[var(--public-navy)]">Jalur Mitra</h3>
                <p className="text-sm text-[#557086]">Pengajuan organisasi hingga program terpublikasi.</p>
              </div>
            </div>
            <ol className="mt-6 space-y-4">
              {[
                ['Ajukan profil organisasi', 'Kirim data PIC, profil lembaga, dan dokumen pendukung.'],
                ['Review admin PSA', 'Pengajuan dapat disetujui, diminta revisi, atau ditolak.'],
                ['Akses portal mitra', 'Akun portal dibuat setelah pengajuan disetujui admin.'],
                ['Publikasikan program', 'Mitra mengajukan program kolaborasi untuk ditinjau dan dibuka ke relawan.'],
              ].map(([title, desc], i) => (
                <li key={title} className="flex gap-4">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-700 font-[family-name:var(--font-display)] text-sm font-bold text-white">{i + 1}</span>
                  <div>
                    <p className="font-semibold text-[var(--public-navy)]">{title}</p>
                    <p className="text-sm leading-relaxed text-[#557086]">{desc}</p>
                  </div>
                </li>
              ))}
            </ol>
            <Link href={PUBLIC_ROUTES.becomePartner} className="public-btn-secondary mt-7 !w-full sm:!w-auto">Pelajari kemitraan</Link>
          </Reveal>
        </div>
      </section>

      <section className="public-container pt-16 sm:pt-20">
        <div className="grid gap-5 lg:grid-cols-12">
          <Reveal className="public-card p-6 sm:p-7 lg:col-span-5">
            <p className="public-eyebrow">Mitra terverifikasi</p>
            <h2 className="public-title mt-3 text-3xl">Jaringan organisasi yang sudah melalui review</h2>
            <p className="public-lead mt-3">Mitra yang tampil di direktori publik adalah organisasi dengan status disetujui oleh PSA.</p>
            <div className="mt-6 space-y-3">
              {[
                { Icon: Compass, text: 'Program memiliki tujuan dan cakupan yang jelas.' },
                { Icon: FileCheck2, text: 'Dokumen dan PIC organisasi ditinjau admin.' },
                { Icon: Sparkles, text: 'Relawan dapat melihat informasi program secara publik.' },
              ].map(({ Icon, text }) => (
                <div key={text} className="flex items-start gap-3 rounded-xl bg-[#f5faff] p-3 text-sm text-[#38566c]">
                  <Icon size={17} className="mt-0.5 shrink-0 text-[var(--public-blue)]" aria-hidden="true" />
                  <span>{text}</span>
                </div>
              ))}
            </div>
            <Link href={PUBLIC_ROUTES.partners} className="public-btn-secondary mt-7 !w-full sm:!w-auto">Lihat direktori mitra</Link>
          </Reveal>

          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
            {partners.filter((p) => p.status === 'approved').slice(0, 4).map((partner, index) => (
              <Reveal key={partner.id} delay={index * 0.04} className="public-card public-card-interactive p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--public-navy)] font-[family-name:var(--font-display)] text-lg font-bold text-white">
                    {partner.name.charAt(0)}
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                    <ShieldCheck size={12} aria-hidden="true" /> Terverifikasi
                  </span>
                </div>
                <h3 className="mt-4 font-[family-name:var(--font-display)] text-lg font-bold tracking-tight text-[var(--public-navy)]">{partner.name}</h3>
                <p className="mt-1 text-sm text-[#557086]">{partner.sector}</p>
                <p className="mt-3 text-sm text-[#60798d]">{partner.city}, {partner.province}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="public-container pt-16 sm:pt-20">
        <Reveal className="max-w-2xl">
          <p className="public-eyebrow">Pertanyaan umum</p>
          <h2 className="public-title mt-3 text-3xl sm:text-4xl">Hal yang sering ditanyakan sebelum bergabung</h2>
        </Reveal>
        <div className="mt-8 grid gap-3">
          {faqs.map((faq, idx) => {
            const open = activeFaq === idx;
            return (
              <Reveal key={faq.q} delay={idx * 0.03}>
                <div className="public-card overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setActiveFaq(open ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-5 text-left sm:px-6"
                    aria-expanded={open}
                  >
                    <span className="font-[family-name:var(--font-display)] text-base font-semibold text-[var(--public-navy)]">{faq.q}</span>
                    <ChevronRight size={18} className={`shrink-0 text-[var(--public-blue)] transition-transform ${open ? 'rotate-90' : ''}`} aria-hidden="true" />
                  </button>
                  {open && <div className="border-t border-[#dce8f1] px-5 py-4 text-sm leading-relaxed text-[#557086] sm:px-6">{faq.a}</div>}
                </div>
              </Reveal>
            );
          })}
        </div>
      </section>

      <section className="public-container pt-16 sm:pt-20">
        <Reveal className="public-surface-dark relative overflow-hidden rounded-[2rem] px-6 py-10 sm:px-10 sm:py-12">
          <div className="public-grid-pattern absolute inset-0 opacity-20" aria-hidden="true" />
          <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="public-eyebrow !text-[#9ec8eb] before:bg-[#9ec8eb]">Mulai sekarang</p>
              <h2 className="mt-3 font-[family-name:var(--font-display)] text-3xl font-bold tracking-tight text-white sm:text-4xl">
                Siap berkontribusi atau membawa program organisasi Anda?
              </h2>
              <p className="mt-3 max-w-xl text-base leading-relaxed text-[#d5e4f0]">
                Pilih jalur yang sesuai. Relawan bisa mendaftar ke program, organisasi bisa mengajukan kemitraan untuk ditinjau PSA.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href={PUBLIC_ROUTES.registerVolunteer} className="public-btn-primary !bg-white !text-[var(--public-navy)] !shadow-none hover:!bg-[#eef6ff]">Daftar Relawan</Link>
              <Link href={PUBLIC_ROUTES.registerPartner} className="public-btn-ghost">Ajukan Kemitraan</Link>
            </div>
          </div>
        </Reveal>
      </section>
    </div>
  );
};
