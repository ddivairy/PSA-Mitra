'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Calendar, MapPin, Users, Building2, ChevronRight, ShieldCheck, Compass, FileCheck2, HeartHandshake, Sparkles, Clock3 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PUBLIC_ROUTES } from '../../lib/public-navigation';
import { Reveal } from './ui/Reveal';
import { ProgramPointsSlot } from './ui/ProgramPointsSlot';
import { getCategoryStyle } from './ui/category';
import { CountUp } from '../ui/CountUp';
import { BannerCarousel } from './BannerCarousel';
import { HOME_BANNERS, type BannerSlide } from '../../data/banners';
import { Accordion, AccordionItem } from '../ui/Accordion';
import { Skeleton } from '../ui/Skeleton';
import { Stepper, type StepItem } from '../ui/Stepper';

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

type JoinTrack = 'volunteer' | 'partner';
const joinTracks: Record<JoinTrack, { label: string; heading: string; intro: string; icon: typeof HeartHandshake; iconClass: string; ctaLabel: string; ctaHref: string; ctaClass: string; steps: StepItem[] }> = {
  volunteer: {
    label: 'Relawan',
    heading: 'Jalur Relawan',
    intro: 'Dari eksplorasi program sampai tindak lanjut admin.',
    icon: HeartHandshake,
    iconClass: 'bg-[var(--public-blue-soft)] text-[var(--public-blue)]',
    ctaLabel: 'Mulai daftar relawan',
    ctaHref: PUBLIC_ROUTES.registerVolunteer,
    ctaClass: 'public-btn-primary mt-7 !w-full sm:!w-auto',
    steps: [
      { label: 'Eksplorasi program', description: 'Temukan kegiatan yang sesuai minat, domisili, dan jadwal.' },
      { label: 'Kirim pendaftaran', description: 'Isi formulir pendaftaran langsung dari halaman program atau daftar relawan.' },
      { label: 'Proses seleksi', description: 'Admin PSA meninjau pendaftaran dan dapat menghubungi Anda.' },
      { label: 'Terima tindak lanjut', description: 'Pantau pembaruan melalui email/WhatsApp dari tim PSA.' },
    ],
  },
  partner: {
    label: 'Mitra',
    heading: 'Jalur Mitra',
    intro: 'Pengajuan organisasi hingga program terpublikasi.',
    icon: Building2,
    iconClass: 'bg-emerald-50 text-emerald-700',
    ctaLabel: 'Pelajari kemitraan',
    ctaHref: PUBLIC_ROUTES.becomePartner,
    ctaClass: 'public-btn-secondary mt-7 !w-full sm:!w-auto',
    steps: [
      { label: 'Ajukan profil organisasi', description: 'Kirim data PIC, profil lembaga, dan dokumen pendukung.' },
      { label: 'Review admin PSA', description: 'Pengajuan dapat disetujui, diminta revisi, atau ditolak.' },
      { label: 'Akses portal mitra', description: 'Akun portal dibuat setelah pengajuan disetujui admin.' },
      { label: 'Publikasikan program', description: 'Mitra mengajukan program kolaborasi untuk ditinjau dan dibuka ke relawan.' },
    ],
  },
};

export const PublicLanding: React.FC = () => {
  const { programs, partners, publicDirectoryLoading } = useApp();
  const [activeTrack, setActiveTrack] = useState<JoinTrack>('volunteer');
  const [activeSteps, setActiveSteps] = useState<Record<JoinTrack, number>>({ volunteer: 0, partner: 0 });
  const tabRefs = useRef<Record<JoinTrack, HTMLButtonElement | null>>({ volunteer: null, partner: null });
  const [bannerSlides, setBannerSlides] = useState<BannerSlide[]>(HOME_BANNERS);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await fetch('/api/public/banners', { cache: 'no-store' });
        if (!res.ok) return;
        const data = await res.json();
        const items = Array.isArray(data?.banners) ? data.banners : [];
        if (!active || items.length === 0) return;
        setBannerSlides(items.map((b: any, i: number) => ({
          id: String(b.id || `banner-${i}`),
          image: String(b.image || ''),
          alt: String(b.alt || b.title || 'Banner PSA'),
          eyebrow: String(b.eyebrow || 'Sorotan PSA'),
          title: String(b.title || ''),
          description: String(b.description || ''),
          ctaLabel: String(b.ctaLabel || 'Lihat detail'),
          ctaHref: String(b.linkUrl || b.ctaHref || '/program'),
        })));
      } catch {
        // Keep fallback banners.
      }
    };
    void load();
    return () => { active = false; };
  }, []);

  const publishedPrograms = programs.filter((p) => p.publishedStatus === 'published').slice(0, 3);
  const openProgramCount = programs.filter((p) => p.publishedStatus === 'published').length;
  const verifiedPartnerCount = partners.filter((partner) => partner.status === 'approved').length;
  const provinceCount = new Set([...programs, ...partners].map((item) => item.province).filter(Boolean)).size;

  const stats = [
    { value: openProgramCount, label: 'Program terbuka', note: 'Siap diikuti relawan' },
    { value: verifiedPartnerCount, label: 'Mitra terverifikasi', note: 'Telah ditinjau PSA' },
    { value: provinceCount, label: 'Provinsi jangkauan', note: 'Jejaring lintas daerah' },
  ];

  const trackOrder: JoinTrack[] = ['volunteer', 'partner'];
  const currentTrack = joinTracks[activeTrack];
  const currentStep = activeSteps[activeTrack];
  const CurrentIcon = currentTrack.icon;

  const onTabKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    const keyMap: Record<string, number> = {
      ArrowRight: (index + 1) % trackOrder.length,
      ArrowLeft: (index - 1 + trackOrder.length) % trackOrder.length,
      Home: 0,
      End: trackOrder.length - 1,
    };
    const nextIndex = keyMap[event.key];
    if (nextIndex === undefined) return;
    event.preventDefault();
    const nextTrack = trackOrder[nextIndex];
    setActiveTrack(nextTrack);
    tabRefs.current[nextTrack]?.focus();
  };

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
                    width={1600}
                    height={1067}
                    className="h-[320px] w-full object-cover sm:h-[420px]"
                    loading="eager"
                    fetchPriority="high"
                    decoding="async"
                  />
                  <div className="absolute inset-x-0 bottom-0 h-[72%] bg-gradient-to-t from-[#071827] via-[#071827]/88 to-transparent sm:h-auto sm:inset-0 sm:bg-gradient-to-t sm:from-[#071827]/95 sm:via-[#071827]/72 sm:to-transparent" aria-hidden="true" />
                  <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6">
                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-white">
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

      <BannerCarousel slides={bannerSlides} />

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
          {publicDirectoryLoading
            ? Array.from({ length: 3 }).map((_, index) => (
                <div key={index} className="public-card overflow-hidden" aria-hidden="true">
                  <Skeleton className="aspect-[16/10] w-full" rounded="sm" />
                  <div className="space-y-3 p-5 sm:p-6">
                    <Skeleton className="h-3 w-24" />
                    <Skeleton className="h-6 w-4/5" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-5/6" />
                    <div className="space-y-2 pt-2">
                      <Skeleton className="h-4 w-2/3" />
                      <Skeleton className="h-4 w-1/2" />
                      <Skeleton className="h-4 w-3/4" />
                    </div>
                  </div>
                </div>
              ))
            : publishedPrograms.map((prog, index) => {
                const style = getCategoryStyle(prog.category);
                const CategoryIcon = style.Icon;
                const quotaRemaining = prog.targetQuota > 0 ? Math.max(prog.targetQuota - prog.enrolledCount, 0) : null;
                const quotaLabel = quotaRemaining === null ? 'Terbuka' : `${quotaRemaining} sisa kuota`;
                return (
                  <Reveal key={prog.id} delay={index * 0.05}>
                    <Link href={`/program/${encodeURIComponent(prog.id)}`} className="public-card public-card-interactive group flex h-full flex-col overflow-hidden">
                      <div className="relative aspect-[16/10] overflow-hidden bg-slate-100">
                        <img src={prog.image} alt={prog.title} width={1200} height={750} className="h-full w-full object-cover transition-transform duration-500 motion-reduce:transition-none group-hover:scale-[1.03]" loading="lazy" decoding="async" />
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
                          <div className="flex items-center gap-2"><MapPin size={15} className="shrink-0 text-[var(--public-blue)]" aria-hidden="true" /><span className="truncate">{prog.city ? `${prog.city}, ${prog.province}` : 'Daring / fleksibel'}</span></div>
                          <div className="flex items-center gap-2"><Calendar size={15} className="shrink-0 text-[var(--public-blue)]" aria-hidden="true" /><span>Mulai {prog.startDate}</span></div>
                          <div className="flex items-center gap-2"><Clock3 size={15} className="shrink-0 text-[var(--public-blue)]" aria-hidden="true" /><span>Deadline {prog.deadline}</span></div>
                          <div className="flex items-center gap-2"><Users size={15} className="shrink-0 text-[var(--public-blue)]" aria-hidden="true" /><span>{quotaLabel}{prog.targetQuota > 0 ? ` · ${prog.enrolledCount}/${prog.targetQuota} terdaftar` : ''}</span></div>
                        </div>
                        <div className="mt-5 flex items-center justify-between border-t border-[var(--public-line)] pt-4 text-sm font-semibold text-[var(--public-blue)]">
                          <span>Lihat detail program</span>
                          <ArrowRight size={16} aria-hidden="true" className="transition-transform motion-reduce:transition-none group-hover:translate-x-1" />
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

        <Reveal className="public-card mt-8 p-5 sm:p-7">
          <div role="tablist" aria-label="Jalur bergabung" className="inline-flex w-full flex-col gap-2 rounded-2xl bg-[#f2f8fc] p-1.5 sm:w-auto sm:flex-row">
            {trackOrder.map((track, index) => {
              const selected = activeTrack === track;
              return (
                <button
                  key={track}
                  ref={(node) => { tabRefs.current[track] = node; }}
                  id={`join-tab-${track}`}
                  role="tab"
                  type="button"
                  aria-selected={selected}
                  aria-controls={`join-panel-${track}`}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => setActiveTrack(track)}
                  onKeyDown={(event) => onTabKeyDown(event, index)}
                  className={['min-h-11 rounded-xl px-5 py-2.5 text-sm font-semibold transition-[background-color,color,box-shadow] duration-[var(--public-duration-fast)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--public-focus)] motion-reduce:transition-none', selected ? 'bg-white text-[var(--public-navy)] shadow-[var(--public-shadow-soft)]' : 'text-[#557086] hover:text-[var(--public-navy)]'].join(' ')}
                >
                  {joinTracks[track].label}
                </button>
              );
            })}
          </div>

          <div
            id={`join-panel-${activeTrack}`}
            role="tabpanel"
            aria-labelledby={`join-tab-${activeTrack}`}
            className="mt-6"
          >
            <div className="flex items-center gap-3">
              <div className={`flex h-12 w-12 items-center justify-center rounded-2xl ${currentTrack.iconClass}`}><CurrentIcon size={22} aria-hidden="true" /></div>
              <div>
                <h3 className="font-[family-name:var(--font-display)] text-xl font-bold text-[var(--public-navy)]">{currentTrack.heading}</h3>
                <p className="text-sm text-[#557086]">{currentTrack.intro}</p>
              </div>
            </div>

            <div className="mt-6">
              <Stepper
                steps={currentTrack.steps}
                current={currentStep}
                onStepChange={(index) => setActiveSteps((prev) => ({ ...prev, [activeTrack]: index }))}
                getStepLabel={(index, step) => `Lihat detail langkah ${index + 1}: ${step.label}`}
              />
            </div>

            <div className="mt-5 rounded-2xl border border-[var(--public-line)] bg-[#f8fbfe] p-5 sm:p-6" aria-live="polite">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--public-blue)]">Detail langkah {currentStep + 1}</p>
              <p className="mt-2 font-[family-name:var(--font-display)] text-lg font-bold text-[var(--public-navy)]">{currentTrack.steps[currentStep].label}</p>
              <p className="mt-2 text-sm leading-relaxed text-[#557086]">{currentTrack.steps[currentStep].description}</p>
            </div>

            <Link href={currentTrack.ctaHref} className={currentTrack.ctaClass}>{currentTrack.ctaLabel}</Link>
          </div>
        </Reveal>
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
                <p className="mt-3 text-sm text-[var(--public-muted)]">{partner.city}, {partner.province}</p>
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
        <Reveal className="mt-8">
          <Accordion defaultOpen="faq-0" className="overflow-hidden rounded-[var(--public-radius-lg)]">
            {faqs.map((faq, idx) => (
              <AccordionItem key={faq.q} id={`faq-${idx}`} title={faq.q}>
                {faq.a}
              </AccordionItem>
            ))}
          </Accordion>
        </Reveal>
      </section>

      <section className="public-container pt-16 sm:pt-20">
        <Reveal className="public-surface-dark relative overflow-hidden rounded-[2rem] px-6 py-10 sm:px-10 sm:py-12">
          <div className="public-grid-pattern absolute inset-0 opacity-20" aria-hidden="true" />
          <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-[#3b8fd8]/20 blur-3xl" aria-hidden="true" />
          <div className="absolute -bottom-20 left-8 h-48 w-48 rounded-full bg-[#8bc7ff]/10 blur-3xl" aria-hidden="true" />
          <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent" aria-hidden="true" />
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
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <Link href={PUBLIC_ROUTES.registerVolunteer} className="public-btn-primary w-full !bg-white !text-[var(--public-navy)] !shadow-none hover:!bg-[#eef6ff] sm:w-auto">Daftar Relawan</Link>
              <Link href={PUBLIC_ROUTES.registerPartner} className="public-btn-ghost w-full sm:w-auto">Ajukan Kemitraan</Link>
            </div>
          </div>
        </Reveal>
      </section>
    </div>
  );
};
