'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Search, MapPin, Calendar, Users, Clock, ChevronRight, Building2, CheckCircle2, SlidersHorizontal, X, LayoutGrid, List, SearchX, Info } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Program } from '../../types';
import { INDONESIA_REGIONS } from '../../data/indonesiaRegions';
import { Modal } from '../common/Modal';
import { Reveal } from './ui/Reveal';
import { ProgramPointsSlot } from './ui/ProgramPointsSlot';
import { getCategoryStyle } from './ui/category';
import { Chip } from '../ui/Chip';
import { Skeleton } from '../ui/Skeleton';
import { EmptyState } from '../ui/EmptyState';
import { ErrorState } from '../ui/ErrorState';
import { Button } from '../ui/Button';

interface ProgramsDirectoryProps {
  onOpenApply: (program: Program) => void;
  selectedProgramForDetail?: Program | null;
  onClearSelectedProgram?: () => void;
}

type ViewMode = 'grid' | 'list';
type SortBy = 'deadline' | 'newest';
type Filters = { category: string; format: string; province: string; city: string; sortBy: SortBy };

const categories = ['Pendidikan', 'Lingkungan', 'Kesehatan', 'Pemberdayaan Masyarakat', 'Teknologi & Digital'];
const defaultFilters: Filters = { category: 'all', format: 'all', province: 'all', city: 'all', sortBy: 'deadline' };

function getApplyState(prog: Program, isApplied: boolean, todayStr: string | null) {
  const isFull = prog.targetQuota > 0 && prog.enrolledCount >= prog.targetQuota;
  const isExecutionClosed = prog.publishedStatus !== 'published' || ['registration_closed', 'selection', 'participants_announced', 'preparing', 'ongoing', 'pending_completion', 'completed', 'canceled'].includes(prog.executionStatus || '');
  const isDeadlinePassed = todayStr !== null && prog.deadline < todayStr;
  return { isFull, isExecutionClosed, isDeadlinePassed, disabled: isFull || isExecutionClosed || isDeadlinePassed, isApplied };
}

function formatIsoDate(iso: string) {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!match) return iso;
  const month = months[Number(match[2]) - 1];
  if (!month) return iso;
  return `${Number(match[3])} ${month} ${match[1]}`;
}

function daysUntil(dateStr: string, todayStr: string | null) {
  if (!todayStr) return null;
  const [y, m, d] = dateStr.split('-').map(Number);
  const [ty, tm, td] = todayStr.split('-').map(Number);
  if (!y || !m || !d || !ty || !tm || !td) return null;
  const target = Date.UTC(y, m - 1, d);
  const today = Date.UTC(ty, tm - 1, td);
  return Math.round((target - today) / 86400000);
}

function deadlineLabel(dateStr: string, days: number | null) {
  if (days === null) return `Batas daftar ${dateStr}`;
  if (days < 0) return `Batas berakhir · ${dateStr}`;
  if (days === 0) return `Batas hari ini · ${dateStr}`;
  return `Sisa ${days} hari · ${dateStr}`;
}

export const ProgramsDirectory: React.FC<ProgramsDirectoryProps> = ({
  onOpenApply,
  selectedProgramForDetail,
  onClearSelectedProgram,
}) => {
  const { programs, applications, currentUser, role, publicDirectoryLoading, publicDirectoryError, refreshPublicDirectory } = useApp();
  const canApplyToProgram = role === 'public' || role === 'volunteer';

  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [filters, setFilters] = useState<Filters>(defaultFilters);
  const [draftFilters, setDraftFilters] = useState<Filters>(defaultFilters);
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [todayStr, setTodayStr] = useState<string | null>(null);
  const [activeModalProgram, setActiveModalProgram] = useState<Program | null>(selectedProgramForDetail || null);

  useEffect(() => { setTodayStr(new Date().toISOString().slice(0, 10)); }, []);
  useEffect(() => { const t = window.setTimeout(() => setDebouncedQuery(searchQuery), 250); return () => window.clearTimeout(t); }, [searchQuery]);
  useEffect(() => { if (selectedProgramForDetail) setActiveModalProgram(selectedProgramForDetail); }, [selectedProgramForDetail]);

  const publishedPrograms = useMemo(() => programs.filter((p) => ['published', 'closed'].includes(p.publishedStatus)), [programs]);
  const availableCities = useMemo(() => {
    const prov = filterSheetOpen ? draftFilters.province : filters.province;
    if (prov === 'all') return [];
    return INDONESIA_REGIONS.find((r) => r.province === prov)?.cities ?? [];
  }, [filters.province, draftFilters.province, filterSheetOpen]);

  const filteredPrograms = useMemo(() => {
    const q = debouncedQuery.toLowerCase().trim();
    return publishedPrograms
      .filter((prog) => {
        const matchSearch = !q || prog.title.toLowerCase().includes(q) || prog.partnerName.toLowerCase().includes(q) || prog.summary.toLowerCase().includes(q) || (prog.city && prog.city.toLowerCase().includes(q));
        const matchCat = filters.category === 'all' || prog.category === filters.category;
        const matchFormat = filters.format === 'all' || prog.format === filters.format;
        const matchProv = filters.province === 'all' || prog.province === filters.province;
        const matchCity = filters.city === 'all' || prog.city === filters.city;
        return matchSearch && matchCat && matchFormat && matchProv && matchCity;
      })
      .sort((a, b) => filters.sortBy === 'deadline' ? new Date(a.deadline).getTime() - new Date(b.deadline).getTime() : new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [publishedPrograms, debouncedQuery, filters]);

  const hasUserApplied = (progId: string) => !!currentUser && applications.some((a) => a.programId === progId && a.volunteerId === currentUser.id && a.status !== 'withdrawn');
  const activeFilterCount = [filters.category, filters.format, filters.province, filters.city].filter((v) => v !== 'all').length + (debouncedQuery ? 1 : 0);
  const draftActiveCount = [draftFilters.category, draftFilters.format, draftFilters.province, draftFilters.city].filter((v) => v !== 'all').length;

  const resetFilters = () => { setSearchQuery(''); setDebouncedQuery(''); setFilters(defaultFilters); setDraftFilters(defaultFilters); };
  const openSheet = () => { setDraftFilters(filters); setFilterSheetOpen(true); };
  const applyDraft = () => { setFilters(draftFilters); setFilterSheetOpen(false); };
  const resetDraft = () => setDraftFilters({ ...defaultFilters, sortBy: draftFilters.sortBy });

  return (
    <div className="pb-16 sm:pb-20">
      <section className="public-container pt-8 sm:pt-12">
        <Reveal className="public-surface-dark relative overflow-hidden rounded-[2rem] px-6 py-10 sm:px-10 sm:py-12">
          <div className="public-grid-pattern absolute inset-0 opacity-20" aria-hidden="true" />
          <div className="relative max-w-3xl">
            <p className="public-eyebrow !text-[#9ec8eb] before:bg-[#9ec8eb]">Katalog program</p>
            <h1 className="mt-4 font-[family-name:var(--font-display)] text-4xl font-bold tracking-tight text-white sm:text-5xl">Temukan program kolaborasi yang cocok untuk Anda</h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#d5e4f0]">Jelajahi program dari mitra terverifikasi PSA. Filter berdasarkan kategori, format, dan wilayah, lalu daftar langsung dari halaman publik.</p>
          </div>
        </Reveal>
      </section>

      <section className="public-container pt-8">
        <Reveal className="public-card p-5 sm:p-6">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-[var(--public-navy)]">
              <SlidersHorizontal size={16} className="text-[var(--public-blue)]" aria-hidden="true" />
              <span>Cari dan filter program</span>
              {activeFilterCount > 0 && <span className="rounded-full bg-[var(--public-blue-soft)] px-2.5 py-0.5 text-xs text-[var(--public-blue)]">{activeFilterCount} filter aktif</span>}
            </div>
            <div className="ml-auto flex items-center gap-2">
              <button type="button" onClick={openSheet} className="public-btn-secondary !min-h-11 !px-4 !py-2 md:!hidden">
                <SlidersHorizontal size={16} aria-hidden="true" /> Filter {activeFilterCount > 0 ? `(${activeFilterCount})` : ''}
              </button>
              <div className="hidden items-center rounded-xl border border-[var(--public-line)] bg-white p-1 md:inline-flex" role="group" aria-label="Mode tampilan">
                <button type="button" aria-pressed={viewMode === 'grid'} aria-label="Tampilan grid" onClick={() => setViewMode('grid')} className={`inline-flex h-11 w-11 items-center justify-center rounded-lg transition-colors ${viewMode === 'grid' ? 'bg-[var(--public-blue-soft)] text-[var(--public-blue)]' : 'text-[var(--public-muted)] hover:bg-slate-50'}`}><LayoutGrid size={18} aria-hidden="true" /></button>
                <button type="button" aria-pressed={viewMode === 'list'} aria-label="Tampilan daftar" onClick={() => setViewMode('list')} className={`inline-flex h-11 w-11 items-center justify-center rounded-lg transition-colors ${viewMode === 'list' ? 'bg-[var(--public-blue-soft)] text-[var(--public-blue)]' : 'text-[var(--public-muted)] hover:bg-slate-50'}`}><List size={18} aria-hidden="true" /></button>
              </div>
            </div>
          </div>

          <div className="mt-4 grid gap-3 md:grid-cols-12">
            <label className="relative md:col-span-6 lg:col-span-5">
              <span className="sr-only">Cari program</span>
              <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--public-muted)]" aria-hidden="true" />
              <input type="search" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Cari program, mitra, atau kota..." className="public-input !pl-11" />
            </label>
            <div className="hidden md:block md:col-span-3 lg:col-span-2">
              <label><span className="sr-only">Format</span><select id="program-filter-format" aria-label="Filter format" value={filters.format} onChange={(e) => setFilters((f) => ({ ...f, format: e.target.value }))} className="public-select"><option value="all">Semua format</option><option value="offline">Tatap muka</option><option value="online">Daring</option><option value="hybrid">Hybrid</option></select></label>
            </div>
            <div className="hidden md:block md:col-span-3 lg:col-span-2">
              <label><span className="sr-only">Urutkan</span><select id="program-filter-sort" aria-label="Urutkan program" value={filters.sortBy} onChange={(e) => setFilters((f) => ({ ...f, sortBy: e.target.value as SortBy }))} className="public-select"><option value="deadline">Batas terdekat</option><option value="newest">Terbaru</option></select></label>
            </div>
            <div className="hidden lg:block lg:col-span-3">
              <label><span className="sr-only">Provinsi</span><select id="program-filter-province" aria-label="Filter provinsi" value={filters.province} onChange={(e) => setFilters((f) => ({ ...f, province: e.target.value, city: 'all' }))} className="public-select"><option value="all">Semua provinsi</option>{INDONESIA_REGIONS.map((r) => <option key={r.province} value={r.province}>{r.province}</option>)}</select></label>
            </div>
          </div>

          <div className="mt-4 -mx-1 overflow-x-auto px-1 pb-1">
            <div className="flex min-w-max gap-2" role="group" aria-label="Filter kategori">
              <Chip selected={filters.category === 'all'} onClick={() => setFilters((f) => ({ ...f, category: 'all' }))}>Semua</Chip>
              {categories.map((c) => <Chip key={c} selected={filters.category === c} onClick={() => setFilters((f) => ({ ...f, category: c }))}>{c}</Chip>)}
            </div>
          </div>

          <div className="mt-4 flex flex-col gap-3 border-t border-[var(--public-line)] pt-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-[#557086]">Menampilkan <strong className="font-[family-name:var(--font-display)] text-[var(--public-navy)]">{filteredPrograms.length}</strong> dari <strong className="font-[family-name:var(--font-display)] text-[var(--public-navy)]">{publishedPrograms.length}</strong> program</p>
            <div className="flex items-center gap-2">
              <div className="inline-flex items-center rounded-xl border border-[var(--public-line)] bg-white p-1 md:hidden" role="group" aria-label="Mode tampilan">
                <button type="button" aria-pressed={viewMode === 'grid'} aria-label="Tampilan grid" onClick={() => setViewMode('grid')} className={`inline-flex h-11 w-11 items-center justify-center rounded-lg ${viewMode === 'grid' ? 'bg-[var(--public-blue-soft)] text-[var(--public-blue)]' : 'text-[var(--public-muted)]'}`}><LayoutGrid size={18} aria-hidden="true" /></button>
                <button type="button" aria-pressed={viewMode === 'list'} aria-label="Tampilan daftar" onClick={() => setViewMode('list')} className={`inline-flex h-11 w-11 items-center justify-center rounded-lg ${viewMode === 'list' ? 'bg-[var(--public-blue-soft)] text-[var(--public-blue)]' : 'text-[var(--public-muted)]'}`}><List size={18} aria-hidden="true" /></button>
              </div>
              {activeFilterCount > 0 && <button type="button" onClick={resetFilters} className="inline-flex min-h-11 items-center gap-1 rounded-lg px-3 text-sm font-semibold text-[var(--public-blue)] hover:bg-blue-50"><X size={14} aria-hidden="true" /> Reset filter</button>}
            </div>
          </div>
        </Reveal>
      </section>

      <section className="public-container pt-8">
        {publicDirectoryError ? (
          <Reveal><ErrorState title="Program belum dapat dimuat" description={publicDirectoryError} onRetry={() => void refreshPublicDirectory()} /></Reveal>
        ) : publicDirectoryLoading ? (
          <div className={viewMode === 'grid' ? 'grid gap-5 md:grid-cols-2 xl:grid-cols-3' : 'grid gap-4'} aria-hidden="true">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className={`public-card overflow-hidden ${viewMode === 'list' ? 'sm:flex' : ''}`}>
                <Skeleton className={viewMode === 'list' ? 'h-52 w-full sm:h-auto sm:w-72' : 'aspect-[16/10] w-full'} rounded="sm" />
                <div className="flex-1 space-y-3 p-5"><Skeleton className="h-3 w-24" /><Skeleton className="h-6 w-4/5" /><Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-2/3" /><Skeleton className="h-2 w-full" rounded="pill" /><div className="flex gap-2 pt-2"><Skeleton className="h-11 flex-1" /><Skeleton className="h-11 flex-1" /></div></div>
              </div>
            ))}
          </div>
        ) : filteredPrograms.length === 0 ? (
          <Reveal>
            <EmptyState
              icon={<SearchX size={28} aria-hidden="true" />}
              title={publishedPrograms.length ? 'Tidak ada program yang sesuai' : 'Belum ada program publik'}
              description={publishedPrograms.length ? 'Coba ubah kata kunci, kategori, format, atau wilayah pencarian Anda.' : 'Belum ada program yang dipublikasikan saat ini. Silakan cek kembali nanti.'}
              action={publishedPrograms.length ? <Button variant="secondary" onClick={resetFilters}>Bersihkan filter</Button> : undefined}
            />
          </Reveal>
        ) : (
          <div className={viewMode === 'grid' ? 'grid gap-5 md:grid-cols-2 xl:grid-cols-3' : 'grid gap-4'}>
            {filteredPrograms.map((prog, index) => {
              const isApplied = hasUserApplied(prog.id);
              const state = getApplyState(prog, isApplied, todayStr);
              const style = getCategoryStyle(prog.category);
              const CategoryIcon = style.Icon;
              const days = daysUntil(prog.deadline, todayStr);
              const quotaPct = prog.targetQuota > 0 ? Math.min(100, Math.round((prog.enrolledCount / prog.targetQuota) * 100)) : 0;
              const quotaText = prog.targetQuota > 0 ? `${prog.enrolledCount} / ${prog.targetQuota} pendaftar` : `${prog.enrolledCount} pendaftar · Terbuka`;
              return (
                <Reveal key={prog.id} delay={Math.min(index * 0.03, 0.18)} className={`public-card public-card-interactive group flex h-full flex-col overflow-hidden ${viewMode === 'list' ? 'md:flex-row' : ''}`}>
                  <div className={`relative overflow-hidden bg-slate-100 ${viewMode === 'list' ? 'aspect-[16/10] md:aspect-auto md:w-[320px] md:shrink-0' : 'aspect-[16/10]'}`}>
                    <img src={prog.image} alt={prog.title} width={1200} height={675} className="h-full w-full object-cover transition-transform duration-500 motion-reduce:transition-none group-hover:scale-[1.03]" loading="lazy" decoding="async" />
                    <div className="absolute left-4 right-4 top-4 flex flex-wrap gap-2">
                      <span className={`inline-flex max-w-full items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1 text-xs font-semibold ${style.chip}`}><CategoryIcon size={13} className="shrink-0" aria-hidden="true" /> <span className="truncate">{prog.category}</span></span>
                      <span className="rounded-full bg-[#0b2238]/80 px-3 py-1 text-xs font-semibold whitespace-nowrap text-white backdrop-blur-sm">{prog.format.toUpperCase()}</span>
                    </div>
                    <ProgramPointsSlot />
                  </div>
                  <div className="flex flex-1 flex-col p-5 sm:p-6">
                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em] text-[var(--public-muted)]"><Building2 size={13} className="shrink-0" aria-hidden="true" /> <span className="truncate">{prog.partnerName}</span></div>
                    <h3 className="mt-2 line-clamp-2 break-words font-[family-name:var(--font-display)] text-xl font-bold tracking-tight text-[var(--public-navy)]"><Link href={`/program/${encodeURIComponent(prog.id)}`} className="hover:text-[var(--public-blue)]">{prog.title}</Link></h3>
                    <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-[#557086]">{prog.summary}</p>
                    <div className="mt-5 space-y-2 text-sm text-[#4e6578]">
                      <div className="flex items-center gap-2"><MapPin size={15} className="shrink-0 text-[var(--public-blue)]" aria-hidden="true" /><span className="truncate">{prog.city ? `${prog.city}, ${prog.province}` : 'Daring / fleksibel'}</span></div>
                      <div className="flex items-center gap-2"><Calendar size={15} className="shrink-0 text-[var(--public-blue)]" aria-hidden="true" /><span>Mulai {prog.startDate}</span></div>
                      <div className="flex items-center gap-2"><Clock size={15} className="shrink-0 text-rose-600" aria-hidden="true" /><span>{deadlineLabel(prog.deadline, days)}</span></div>
                    </div>

                    <div className="mt-auto border-t border-[var(--public-line)] pt-4">
                      <div className="flex items-center justify-between gap-3 text-sm text-[#557086]">
                        <span><strong className="font-[family-name:var(--font-display)] text-[var(--public-navy)]">{quotaText}</strong></span>
                        {prog.targetQuota > 0 && <span className="text-xs font-semibold text-[var(--public-muted)]">{quotaPct}%</span>}
                      </div>
                      {prog.targetQuota > 0 && (
                        <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#e5eff8]" role="progressbar" aria-valuenow={prog.enrolledCount} aria-valuemin={0} aria-valuemax={prog.targetQuota} aria-label="Kuota pendaftar">
                          <div className="h-full rounded-full bg-[linear-gradient(90deg,#3479c5,#5d9fdc)] transition-[width] duration-500 motion-reduce:transition-none" style={{ width: `${quotaPct}%` }} />
                        </div>
                      )}
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2">
                      <button type="button" onClick={() => setActiveModalProgram(prog)} className="public-btn-secondary !min-h-11 !flex-1 !px-4 !py-2.5">Detail</button>
                      {!canApplyToProgram ? (
                        <Link href={`/program/${encodeURIComponent(prog.id)}`} className="public-btn-primary !min-h-11 !flex-1 !px-4 !py-2.5">Lihat</Link>
                      ) : state.isApplied ? (
                        <span className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 text-sm font-semibold text-emerald-700"><CheckCircle2 size={15} aria-hidden="true" /> Terdaftar</span>
                      ) : state.disabled ? (
                        <span className="inline-flex min-h-11 flex-1 items-center justify-center rounded-xl border border-slate-200 bg-slate-100 px-4 text-sm font-semibold text-slate-500">
                          {state.isExecutionClosed ? 'Pendaftaran ditutup' : state.isDeadlinePassed ? 'Batas berakhir' : 'Kuota penuh'}
                        </span>
                      ) : (
                        <button type="button" onClick={() => onOpenApply(prog)} className="public-btn-primary !min-h-11 !flex-1 !px-4 !py-2.5">Daftar</button>
                      )}
                    </div>
                  </div>
                </Reveal>
              );
            })}
          </div>
        )}
      </section>

      <Modal isOpen={filterSheetOpen} onClose={() => setFilterSheetOpen(false)} title="Filter program" subtitle="Sesuaikan hasil katalog, lalu terapkan filter." maxWidth="lg" position="bottom">
        <div className="space-y-4">
          <label className="block text-sm font-semibold text-[var(--public-navy)]">Format
            <select value={draftFilters.format} onChange={(e) => setDraftFilters((f) => ({ ...f, format: e.target.value }))} className="public-select mt-2"><option value="all">Semua format</option><option value="offline">Tatap muka</option><option value="online">Daring</option><option value="hybrid">Hybrid</option></select>
          </label>
          <label className="block text-sm font-semibold text-[var(--public-navy)]">Provinsi
            <select value={draftFilters.province} onChange={(e) => setDraftFilters((f) => ({ ...f, province: e.target.value, city: 'all' }))} className="public-select mt-2"><option value="all">Semua provinsi</option>{INDONESIA_REGIONS.map((r) => <option key={r.province} value={r.province}>{r.province}</option>)}</select>
          </label>
          <label className="block text-sm font-semibold text-[var(--public-navy)]">Kota
            <select value={draftFilters.city} onChange={(e) => setDraftFilters((f) => ({ ...f, city: e.target.value }))} disabled={draftFilters.province === 'all'} className="public-select mt-2 disabled:bg-slate-100 disabled:text-slate-400"><option value="all">Semua kota</option>{availableCities.map((ct) => <option key={ct} value={ct}>{ct}</option>)}</select>
          </label>
          <label className="block text-sm font-semibold text-[var(--public-navy)]">Urutan
            <select value={draftFilters.sortBy} onChange={(e) => setDraftFilters((f) => ({ ...f, sortBy: e.target.value as SortBy }))} className="public-select mt-2"><option value="deadline">Batas pendaftaran terdekat</option><option value="newest">Program terbaru</option></select>
          </label>
        </div>
        <div className="mt-6 flex flex-col-reverse gap-3 border-t border-[var(--public-line)] pt-5 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={resetDraft} className="!w-full sm:!w-auto">Reset</Button>
          <Button onClick={applyDraft} className="!w-full sm:!w-auto">Terapkan {draftActiveCount > 0 ? `(${draftActiveCount})` : ''}</Button>
        </div>
      </Modal>

      {activeModalProgram && (
        <Modal
          isOpen={!!activeModalProgram}
          onClose={() => { setActiveModalProgram(null); if (onClearSelectedProgram) onClearSelectedProgram(); }}
          title={activeModalProgram.title}
          subtitle={`Diselenggarakan oleh ${activeModalProgram.partnerName}`}
          maxWidth="4xl"
        >
          <ProgramDetailModalContent program={activeModalProgram} canApplyToProgram={canApplyToProgram} hasUserApplied={hasUserApplied} todayStr={todayStr} onClose={() => { setActiveModalProgram(null); if (onClearSelectedProgram) onClearSelectedProgram(); }} onOpenApply={(prog) => { setActiveModalProgram(null); onOpenApply(prog); }} />
        </Modal>
      )}
    </div>
  );
};

function ProgramDetailModalContent({ program, canApplyToProgram, hasUserApplied, todayStr, onClose, onOpenApply }: { program: Program; canApplyToProgram: boolean; hasUserApplied: (id: string) => boolean; todayStr: string | null; onClose: () => void; onOpenApply: (p: Program) => void }) {
  const state = getApplyState(program, hasUserApplied(program.id), todayStr);
  return (
    <div className="space-y-6">
      <div className="overflow-hidden rounded-2xl border border-[var(--public-line)]">
        <img src={program.image} alt={program.title} width={1200} height={675} className="max-h-72 w-full object-cover" loading="lazy" decoding="async" />
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[['Batas pendaftaran', program.deadline], ['Periode kegiatan', program.startDate], ['Kuota', `${program.enrolledCount} / ${program.targetQuota > 0 ? program.targetQuota : 'Terbuka'}`], ['Lokasi', program.city || 'Daring']].map(([label, value]) => (
          <div key={label} className="rounded-xl bg-[#f7fbff] p-4"><div className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--public-muted)]">{label}</div><div className="mt-1 text-sm font-semibold text-[var(--public-navy)]">{value}</div></div>
        ))}
      </div>
      <section className="rounded-2xl border border-blue-100 bg-blue-50/60 p-5">
        <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[var(--public-blue)]">Status pelaksanaan</p>
        <p className="mt-1 font-[family-name:var(--font-display)] text-lg font-bold text-[var(--public-navy)]">{program.publishedStatus === 'closed' ? 'Pendaftaran ditutup oleh admin' : ({ planned: 'Segera dibuka', registration_open: 'Pendaftaran dibuka', registration_closed: 'Pendaftaran ditutup', selection: 'Seleksi peserta', participants_announced: 'Pengumuman peserta', preparing: 'Persiapan kegiatan', ongoing: 'Sedang berlangsung', pending_completion: 'Menunggu verifikasi selesai', completed: 'Selesai', canceled: 'Dibatalkan' }[program.executionStatus || 'planned'])}</p>
        {program.publicAnnouncement && <p className="mt-2 text-sm text-[var(--public-muted)]">{program.publicAnnouncement}</p>}
        {program.publicTimeline?.length ? <ol className="mt-4 space-y-2 border-l border-blue-200 pl-4">{program.publicTimeline.map((event, idx) => <li key={`${event.createdAt}-${idx}`} className="text-sm text-[var(--public-muted)]"><time className="mr-2 text-xs font-medium text-[var(--public-muted)]" dateTime={event.createdAt}>{formatIsoDate(event.createdAt)}</time>{event.announcement || event.status}</li>)}</ol> : null}
      </section>
      <section><h4 className="font-[family-name:var(--font-display)] text-lg font-bold text-[var(--public-navy)]">Deskripsi program</h4><p className="mt-2 text-sm leading-relaxed text-[var(--public-muted)]">{program.description}</p></section>
      {program.objectives?.length > 0 && <section><h4 className="font-[family-name:var(--font-display)] text-lg font-bold text-[var(--public-navy)]">Tujuan & capaian</h4><ul className="mt-3 space-y-2">{program.objectives.map((obj, i) => <li key={i} className="flex items-start gap-2 text-sm text-[var(--public-muted)]"><CheckCircle2 size={16} className="mt-0.5 shrink-0 text-[var(--public-blue)]" aria-hidden="true" /><span>{obj}</span></li>)}</ul></section>}
      <div className="grid gap-4 sm:grid-cols-2">
        <section className="public-card p-5"><h4 className="font-[family-name:var(--font-display)] text-base font-bold text-[var(--public-navy)]">Jadwal & lokasi</h4><p className="mt-2 text-sm text-[var(--public-muted)]"><strong>Jadwal:</strong> {program.schedule}</p>{program.address && <p className="mt-2 text-sm text-[var(--public-muted)]"><strong>Alamat:</strong> {program.address}</p>}</section>
        <section className="public-card p-5"><h4 className="font-[family-name:var(--font-display)] text-base font-bold text-[var(--public-navy)]">Persyaratan relawan</h4><ul className="mt-2 space-y-1.5 text-sm text-[var(--public-muted)]">{program.requirements.map((req, idx) => <li key={idx} className="flex gap-2"><span className="text-[var(--public-blue)]">•</span><span>{req}</span></li>)}</ul></section>
      </div>
      {program.accessibilityInfo && <div className="flex items-start gap-3 rounded-xl border border-blue-100 bg-blue-50/60 p-4 text-sm text-[#35546a]"><Info size={18} className="mt-0.5 shrink-0 text-[var(--public-blue)]" aria-hidden="true" /><div><span className="font-semibold text-[var(--public-navy)]">Aksesibilitas: </span>{program.accessibilityInfo}</div></div>}
      <div className="text-sm text-[var(--public-muted)]">Narahubung: <strong className="text-[var(--public-navy)]">{program.picName}</strong> ({program.picContact})</div>
      <div className="flex flex-col-reverse gap-3 border-t border-[var(--public-line)] pt-5 sm:flex-row sm:justify-end">
        <button type="button" onClick={onClose} className="public-btn-secondary !rounded-xl">Tutup</button>
        {!canApplyToProgram ? (
          <span className="inline-flex min-h-11 items-center justify-center px-4 text-sm text-[#557086]">Pendaftaran publik dapat dilakukan tanpa akun.</span>
        ) : state.isApplied ? (
          <span className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-5 text-sm font-semibold text-emerald-700"><CheckCircle2 size={16} aria-hidden="true" /> Anda sudah terdaftar</span>
        ) : state.isFull ? (
          <span className="inline-flex min-h-11 items-center justify-center rounded-xl border border-slate-200 bg-slate-100 px-5 text-sm font-semibold text-slate-500">Pendaftaran ditutup (kuota penuh)</span>
        ) : state.isExecutionClosed ? (
          <span className="inline-flex min-h-11 items-center justify-center rounded-xl border border-slate-200 bg-slate-100 px-5 text-sm font-semibold text-slate-500">Pendaftaran ditutup pada tahap ini</span>
        ) : state.isDeadlinePassed ? (
          <span className="inline-flex min-h-11 items-center justify-center rounded-xl border border-slate-200 bg-slate-100 px-5 text-sm font-semibold text-slate-500">Pendaftaran telah berakhir</span>
        ) : (
          <button type="button" onClick={() => onOpenApply(program)} className="public-btn-primary !rounded-xl">Daftar sebagai relawan <ChevronRight size={16} aria-hidden="true" /></button>
        )}
      </div>
    </div>
  );
}
