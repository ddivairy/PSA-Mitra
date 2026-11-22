'use client';

import React, { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import { Search, MapPin, Calendar, Users, Clock, ChevronRight, Building2, CheckCircle2, Info, SlidersHorizontal, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Program } from '../../types';
import { INDONESIA_REGIONS } from '../../data/indonesiaRegions';
import { Modal } from '../common/Modal';
import { Reveal } from './ui/Reveal';
import { ProgramPointsSlot } from './ui/ProgramPointsSlot';
import { getCategoryStyle } from './ui/category';

interface ProgramsDirectoryProps {
  onOpenApply: (program: Program) => void;
  selectedProgramForDetail?: Program | null;
  onClearSelectedProgram?: () => void;
}

const categories = ['Pendidikan', 'Lingkungan', 'Kesehatan', 'Pemberdayaan Masyarakat', 'Teknologi & Digital'];

export const ProgramsDirectory: React.FC<ProgramsDirectoryProps> = ({
  onOpenApply,
  selectedProgramForDetail,
  onClearSelectedProgram,
}) => {
  const { programs, applications, currentUser, role, publicDirectoryLoading, publicDirectoryError, refreshPublicDirectory } = useApp();
  const canApplyToProgram = role === 'public' || role === 'volunteer';

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedFormat, setSelectedFormat] = useState<string>('all');
  const [selectedProvince, setSelectedProvince] = useState<string>('all');
  const [selectedCity, setSelectedCity] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'deadline' | 'newest'>('deadline');
  const [activeModalProgram, setActiveModalProgram] = useState<Program | null>(selectedProgramForDetail || null);

  useEffect(() => {
    if (selectedProgramForDetail) setActiveModalProgram(selectedProgramForDetail);
  }, [selectedProgramForDetail]);

  const availableCities = useMemo(() => {
    if (selectedProvince === 'all') return [];
    const found = INDONESIA_REGIONS.find((r) => r.province === selectedProvince);
    return found ? found.cities : [];
  }, [selectedProvince]);

  const filteredPrograms = useMemo(() => {
    return programs
      .filter((prog) => {
        if (!['published', 'closed'].includes(prog.publishedStatus)) return false;
        const q = searchQuery.toLowerCase().trim();
        const matchSearch = !q || prog.title.toLowerCase().includes(q) || prog.partnerName.toLowerCase().includes(q) || prog.summary.toLowerCase().includes(q) || (prog.city && prog.city.toLowerCase().includes(q));
        const matchCat = selectedCategory === 'all' || prog.category === selectedCategory;
        const matchFormat = selectedFormat === 'all' || prog.format === selectedFormat;
        const matchProv = selectedProvince === 'all' || prog.province === selectedProvince;
        const matchCity = selectedCity === 'all' || prog.city === selectedCity;
        return matchSearch && matchCat && matchFormat && matchProv && matchCity;
      })
      .sort((a, b) => {
        if (sortBy === 'deadline') return new Date(a.deadline).getTime() - new Date(b.deadline).getTime();
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
  }, [programs, searchQuery, selectedCategory, selectedFormat, selectedProvince, selectedCity, sortBy]);

  const hasUserApplied = (progId: string) => {
    if (!currentUser) return false;
    return applications.some((a) => a.programId === progId && a.volunteerId === currentUser.id && a.status !== 'withdrawn');
  };

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('all');
    setSelectedFormat('all');
    setSelectedProvince('all');
    setSelectedCity('all');
  };

  const activeFilterCount = [selectedCategory, selectedFormat, selectedProvince, selectedCity].filter((v) => v !== 'all').length + (searchQuery ? 1 : 0);

  return (
    <div className="pb-16 sm:pb-20">
      <section className="public-container pt-8 sm:pt-12">
        <Reveal className="public-surface-dark relative overflow-hidden rounded-[2rem] px-6 py-10 sm:px-10 sm:py-12">
          <div className="public-grid-pattern absolute inset-0 opacity-20" aria-hidden="true" />
          <div className="relative max-w-3xl">
            <p className="public-eyebrow !text-[#9ec8eb] before:bg-[#9ec8eb]">Katalog program</p>
            <h1 className="mt-4 font-[family-name:var(--font-display)] text-4xl font-bold tracking-tight text-white sm:text-5xl">
              Temukan program kolaborasi yang cocok untuk Anda
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#d5e4f0]">
              Jelajahi program dari mitra terverifikasi PSA. Filter berdasarkan kategori, format, dan wilayah, lalu daftar langsung dari halaman publik.
            </p>
          </div>
        </Reveal>
      </section>

      <section className="public-container pt-8">
        <Reveal className="public-card p-5 sm:p-6">
          <div className="flex items-center gap-2 text-sm font-semibold text-[var(--public-navy)]">
            <SlidersHorizontal size={16} className="text-[var(--public-blue)]" aria-hidden="true" />
            <span>Cari dan filter program</span>
            {activeFilterCount > 0 && <span className="rounded-full bg-[var(--public-blue-soft)] px-2.5 py-0.5 text-xs text-[var(--public-blue)]">{activeFilterCount} filter aktif</span>}
          </div>

          <div className="mt-4 grid gap-3 lg:grid-cols-12">
            <label className="relative lg:col-span-5">
              <span className="sr-only">Cari program</span>
              <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6b8294]" aria-hidden="true" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari program, mitra, atau kota..."
                className="public-input !pl-11"
              />
            </label>
            <label className="lg:col-span-2"><span className="sr-only">Kategori</span>
              <select value={selectedCategory} onChange={(e) => setSelectedCategory(e.target.value)} className="public-select">
                <option value="all">Semua kategori</option>
                {categories.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </label>
            <label className="lg:col-span-2"><span className="sr-only">Format</span>
              <select value={selectedFormat} onChange={(e) => setSelectedFormat(e.target.value)} className="public-select">
                <option value="all">Semua format</option>
                <option value="offline">Tatap muka</option>
                <option value="online">Daring</option>
                <option value="hybrid">Hybrid</option>
              </select>
            </label>
            <label className="lg:col-span-3"><span className="sr-only">Urutkan</span>
              <select value={sortBy} onChange={(e) => setSortBy(e.target.value as 'deadline' | 'newest')} className="public-select">
                <option value="deadline">Batas pendaftaran terdekat</option>
                <option value="newest">Program terbaru</option>
              </select>
            </label>
            <label className="lg:col-span-3"><span className="sr-only">Provinsi</span>
              <select value={selectedProvince} onChange={(e) => { setSelectedProvince(e.target.value); setSelectedCity('all'); }} className="public-select">
                <option value="all">Semua provinsi</option>
                {INDONESIA_REGIONS.map((r) => <option key={r.province} value={r.province}>{r.province}</option>)}
              </select>
            </label>
            <label className="lg:col-span-3"><span className="sr-only">Kota</span>
              <select value={selectedCity} onChange={(e) => setSelectedCity(e.target.value)} disabled={selectedProvince === 'all'} className="public-select disabled:bg-slate-100 disabled:text-slate-400">
                <option value="all">Semua kota</option>
                {availableCities.map((ct) => <option key={ct} value={ct}>{ct}</option>)}
              </select>
            </label>
            <div className="flex items-center justify-between gap-3 rounded-xl bg-[#f7fbff] px-4 py-3 text-sm text-[#557086] lg:col-span-6">
              <span><strong className="font-[family-name:var(--font-display)] text-[var(--public-navy)]">{filteredPrograms.length}</strong> program ditemukan</span>
              {activeFilterCount > 0 && (
                <button type="button" onClick={resetFilters} className="inline-flex min-h-11 items-center gap-1 font-semibold text-[var(--public-blue)] hover:text-[#245f9b]">
                  <X size={14} aria-hidden="true" /> Reset filter
                </button>
              )}
            </div>
          </div>
        </Reveal>
      </section>

      <section className="public-container pt-8">
        {filteredPrograms.length === 0 ? (
          <Reveal className="public-card px-6 py-14 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#eef5fc] text-[var(--public-blue)]">
              <Info size={26} aria-hidden="true" />
            </div>
            <h2 className="mt-5 font-[family-name:var(--font-display)] text-2xl font-bold text-[var(--public-navy)]">
              {publicDirectoryLoading ? 'Memuat program...' : publicDirectoryError ? 'Program belum dapat dimuat' : 'Tidak ada program yang sesuai'}
            </h2>
            <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-[#557086]">
              {publicDirectoryError || (publicDirectoryLoading ? 'Mengambil program yang telah disetujui dari PSA.' : programs.length ? 'Coba ubah kata kunci, kategori, atau wilayah pencarian.' : 'Belum ada program yang dipublikasikan saat ini.')}
            </p>
            {!publicDirectoryLoading && (publicDirectoryError || programs.length > 0) && (
              <button type="button" onClick={publicDirectoryError ? () => void refreshPublicDirectory() : resetFilters} className="public-btn-primary mt-6">
                {publicDirectoryError ? 'Coba lagi' : 'Bersihkan filter'}
              </button>
            )}
          </Reveal>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {filteredPrograms.map((prog, index) => {
              const isApplied = hasUserApplied(prog.id);
              const isFull = prog.targetQuota > 0 && prog.enrolledCount >= prog.targetQuota;
              const isExecutionClosed = prog.publishedStatus !== 'published' || ['registration_closed', 'selection', 'participants_announced', 'preparing', 'ongoing', 'pending_completion', 'completed', 'canceled'].includes(prog.executionStatus || '');
              const isDeadlinePassed = prog.deadline < new Date().toISOString().slice(0, 10);
              const style = getCategoryStyle(prog.category);
              const CategoryIcon = style.Icon;
              return (
                <Reveal key={prog.id} delay={Math.min(index * 0.03, 0.18)} className="public-card public-card-interactive group flex h-full flex-col overflow-hidden">
                  <div className="relative aspect-[16/10] overflow-hidden bg-slate-100">
                    <img src={prog.image} alt={prog.title} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" loading="lazy" />
                    <div className="absolute left-4 right-4 top-4 flex flex-wrap gap-2">
                      <span className={`inline-flex max-w-full items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1 text-xs font-semibold ${style.chip}`}>
                        <CategoryIcon size={13} className="shrink-0" aria-hidden="true" /> <span className="truncate">{prog.category}</span>
                      </span>
                      <span className="rounded-full bg-[#0b2238]/80 px-3 py-1 text-xs font-semibold whitespace-nowrap text-white backdrop-blur-sm">{prog.format.toUpperCase()}</span>
                    </div>
                    <ProgramPointsSlot />
                  </div>
                  <div className="flex flex-1 flex-col p-5 sm:p-6">
                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em] text-[#60798d]">
                      <Building2 size={13} className="shrink-0" aria-hidden="true" /> <span className="truncate">{prog.partnerName}</span>
                    </div>
                    <h3 className="mt-2 line-clamp-2 break-words font-[family-name:var(--font-display)] text-xl font-bold tracking-tight text-[var(--public-navy)]">
                      <Link href={`/program/${encodeURIComponent(prog.id)}`} className="hover:text-[var(--public-blue)]">{prog.title}</Link>
                    </h3>
                    <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-[#557086]">{prog.summary}</p>
                    <div className="mt-5 space-y-2 text-sm text-[#4e6578]">
                      <div className="flex items-center gap-2"><MapPin size={15} className="shrink-0 text-[var(--public-blue)]" aria-hidden="true" /><span className="truncate">{prog.city ? `${prog.city}, ${prog.province}` : 'Daring / fleksibel'}</span></div>
                      <div className="flex items-center gap-2"><Calendar size={15} className="shrink-0 text-[var(--public-blue)]" aria-hidden="true" /><span>Mulai {prog.startDate}</span></div>
                      <div className="flex items-center gap-2"><Clock size={15} className="shrink-0 text-rose-600" aria-hidden="true" /><span>Batas daftar {prog.deadline}</span></div>
                    </div>

                    <div className="mt-auto border-t border-[#dce8f1] pt-4 text-sm">
                      <span className="text-[#557086]"><strong className="font-[family-name:var(--font-display)] text-[var(--public-navy)]">{prog.enrolledCount}</strong> / {prog.targetQuota > 0 ? prog.targetQuota : 'Terbuka'} pendaftar</span>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2">
                      <button type="button" onClick={() => setActiveModalProgram(prog)} className="public-btn-secondary !min-h-11 !flex-1 !px-4 !py-2.5">
                        Detail
                      </button>
                      {!canApplyToProgram ? (
                        <Link href={`/program/${encodeURIComponent(prog.id)}`} className="public-btn-primary !min-h-11 !flex-1 !px-4 !py-2.5">Lihat</Link>
                      ) : isApplied ? (
                        <span className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 text-sm font-semibold text-emerald-700">
                          <CheckCircle2 size={15} aria-hidden="true" /> Terdaftar
                        </span>
                      ) : isFull || isExecutionClosed || isDeadlinePassed ? (
                        <span className="inline-flex min-h-11 flex-1 items-center justify-center rounded-xl border border-slate-200 bg-slate-100 px-4 text-sm font-semibold text-slate-500">
                          {isExecutionClosed ? 'Pendaftaran ditutup' : isDeadlinePassed ? 'Batas berakhir' : 'Kuota penuh'}
                        </span>
                      ) : (
                        <button type="button" onClick={() => onOpenApply(prog)} className="public-btn-primary !min-h-11 !flex-1 !px-4 !py-2.5">
                          Daftar
                        </button>
                      )}
                    </div>
                  </div>
                </Reveal>
              );
            })}
          </div>
        )}
      </section>

      {activeModalProgram && (
        <Modal
          isOpen={!!activeModalProgram}
          onClose={() => {
            setActiveModalProgram(null);
            if (onClearSelectedProgram) onClearSelectedProgram();
          }}
          title={activeModalProgram.title}
          subtitle={`Diselenggarakan oleh ${activeModalProgram.partnerName}`}
          maxWidth="4xl"
        >
          <div className="space-y-6">
            <div className="overflow-hidden rounded-2xl border border-[#d7e4ee]">
              <img src={activeModalProgram.image} alt={activeModalProgram.title} className="max-h-72 w-full object-cover" />
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[
                ['Batas pendaftaran', activeModalProgram.deadline],
                ['Periode kegiatan', activeModalProgram.startDate],
                ['Kuota', `${activeModalProgram.enrolledCount} / ${activeModalProgram.targetQuota > 0 ? activeModalProgram.targetQuota : 'Terbuka'}`],
                ['Lokasi', activeModalProgram.city || 'Daring'],
              ].map(([label, value]) => (
                <div key={label} className="rounded-xl bg-[#f7fbff] p-4">
                  <div className="text-xs font-semibold uppercase tracking-[0.08em] text-[#60798d]">{label}</div>
                  <div className="mt-1 text-sm font-semibold text-[var(--public-navy)]">{value}</div>
                </div>
              ))}
            </div>

            <section className="rounded-2xl border border-blue-100 bg-blue-50/60 p-5">
              <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[var(--public-blue)]">Status pelaksanaan</p>
              <p className="mt-1 font-[family-name:var(--font-display)] text-lg font-bold text-[var(--public-navy)]">
                {activeModalProgram.publishedStatus === 'closed' ? 'Pendaftaran ditutup oleh admin' : ({ planned: 'Segera dibuka', registration_open: 'Pendaftaran dibuka', registration_closed: 'Pendaftaran ditutup', selection: 'Seleksi peserta', participants_announced: 'Pengumuman peserta', preparing: 'Persiapan kegiatan', ongoing: 'Sedang berlangsung', pending_completion: 'Menunggu verifikasi selesai', completed: 'Selesai', canceled: 'Dibatalkan' }[activeModalProgram.executionStatus || 'planned'])}
              </p>
              {activeModalProgram.publicAnnouncement && <p className="mt-2 text-sm text-[#476276]">{activeModalProgram.publicAnnouncement}</p>}
              {activeModalProgram.publicTimeline?.length ? (
                <ol className="mt-4 space-y-2 border-l border-blue-200 pl-4">
                  {activeModalProgram.publicTimeline.map((event, idx) => (
                    <li key={`${event.createdAt}-${idx}`} className="text-sm text-[#476276]">
                      <time className="mr-2 text-xs font-medium text-[#60798d]" dateTime={event.createdAt}>{new Date(event.createdAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}</time>
                      {event.announcement || event.status}
                    </li>
                  ))}
                </ol>
              ) : null}
            </section>

            <section>
              <h4 className="font-[family-name:var(--font-display)] text-lg font-bold text-[var(--public-navy)]">Deskripsi program</h4>
              <p className="mt-2 text-sm leading-relaxed text-[#476276]">{activeModalProgram.description}</p>
            </section>

            {activeModalProgram.objectives?.length > 0 && (
              <section>
                <h4 className="font-[family-name:var(--font-display)] text-lg font-bold text-[var(--public-navy)]">Tujuan & capaian</h4>
                <ul className="mt-3 space-y-2">
                  {activeModalProgram.objectives.map((obj, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-[#476276]">
                      <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-[var(--public-blue)]" aria-hidden="true" />
                      <span>{obj}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <section className="public-card p-5">
                <h4 className="font-[family-name:var(--font-display)] text-base font-bold text-[var(--public-navy)]">Jadwal & lokasi</h4>
                <p className="mt-2 text-sm text-[#476276]"><strong>Jadwal:</strong> {activeModalProgram.schedule}</p>
                {activeModalProgram.address && <p className="mt-2 text-sm text-[#476276]"><strong>Alamat:</strong> {activeModalProgram.address}</p>}
              </section>
              <section className="public-card p-5">
                <h4 className="font-[family-name:var(--font-display)] text-base font-bold text-[var(--public-navy)]">Persyaratan relawan</h4>
                <ul className="mt-2 space-y-1.5 text-sm text-[#476276]">
                  {activeModalProgram.requirements.map((req, idx) => <li key={idx} className="flex gap-2"><span className="text-[var(--public-blue)]">•</span><span>{req}</span></li>)}
                </ul>
              </section>
            </div>

            {activeModalProgram.accessibilityInfo && (
              <div className="flex items-start gap-3 rounded-xl border border-blue-100 bg-blue-50/60 p-4 text-sm text-[#35546a]">
                <Info size={18} className="mt-0.5 shrink-0 text-[var(--public-blue)]" aria-hidden="true" />
                <div><span className="font-semibold text-[var(--public-navy)]">Aksesibilitas: </span>{activeModalProgram.accessibilityInfo}</div>
              </div>
            )}

            <div className="text-sm text-[#60798d]">Narahubung: <strong className="text-[var(--public-navy)]">{activeModalProgram.picName}</strong> ({activeModalProgram.picContact})</div>

            <div className="flex flex-col-reverse gap-3 border-t border-[#dce8f1] pt-5 sm:flex-row sm:justify-end">
              <button type="button" onClick={() => { setActiveModalProgram(null); if (onClearSelectedProgram) onClearSelectedProgram(); }} className="public-btn-secondary !rounded-xl">Tutup</button>
              {!canApplyToProgram ? (
                <span className="inline-flex min-h-11 items-center justify-center px-4 text-sm text-[#557086]">Pendaftaran publik dapat dilakukan tanpa akun.</span>
              ) : hasUserApplied(activeModalProgram.id) ? (
                <span className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-5 text-sm font-semibold text-emerald-700"><CheckCircle2 size={16} aria-hidden="true" /> Anda sudah terdaftar</span>
              ) : activeModalProgram.targetQuota > 0 && activeModalProgram.enrolledCount >= activeModalProgram.targetQuota ? (
                <span className="inline-flex min-h-11 items-center justify-center rounded-xl border border-slate-200 bg-slate-100 px-5 text-sm font-semibold text-slate-500">Pendaftaran ditutup (kuota penuh)</span>
              ) : activeModalProgram.publishedStatus !== 'published' || ['registration_closed', 'selection', 'participants_announced', 'preparing', 'ongoing', 'pending_completion', 'completed', 'canceled'].includes(activeModalProgram.executionStatus || '') ? (
                <span className="inline-flex min-h-11 items-center justify-center rounded-xl border border-slate-200 bg-slate-100 px-5 text-sm font-semibold text-slate-500">Pendaftaran ditutup pada tahap ini</span>
              ) : activeModalProgram.deadline < new Date().toISOString().slice(0, 10) ? (
                <span className="inline-flex min-h-11 items-center justify-center rounded-xl border border-slate-200 bg-slate-100 px-5 text-sm font-semibold text-slate-500">Pendaftaran telah berakhir</span>
              ) : (
                <button type="button" onClick={() => { const prog = activeModalProgram; setActiveModalProgram(null); onOpenApply(prog); }} className="public-btn-primary !rounded-xl">
                  Daftar sebagai relawan <ChevronRight size={16} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
