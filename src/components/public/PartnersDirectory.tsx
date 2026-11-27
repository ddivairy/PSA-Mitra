'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Search, ShieldCheck, Globe, MapPin, Briefcase, Building2, ExternalLink } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Reveal } from './ui/Reveal';
import { Skeleton } from '@/src/components/ui/Skeleton';
import { EmptyState } from '@/src/components/ui/EmptyState';
import { ErrorState } from '@/src/components/ui/ErrorState';
import { Badge } from '@/src/components/ui/Badge';
import { Card } from '@/src/components/ui/Card';
import { Button } from '@/src/components/ui/Button';

const typePalette: Record<string, string> = {
  corporate: 'from-sky-700 to-blue-500',
  foundation: 'from-emerald-700 to-teal-500',
  community: 'from-amber-600 to-orange-400',
  university: 'from-violet-700 to-indigo-500',
  school: 'from-cyan-700 to-sky-500',
};

function getOrgTypeLabel(t: string) {
  switch (t) {
    case 'corporate': return 'Perusahaan / CSR';
    case 'foundation': return 'Yayasan Nirlaba';
    case 'community': return 'Komunitas Sosial';
    case 'university': return 'Universitas / Kampus';
    case 'school': return 'Sekolah / Pendidikan';
    default: return 'Institusi / Lembaga';
  }
}

function PartnersSkeleton() {
  return (
    <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3" aria-hidden="true">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="rounded-[var(--public-radius-xl)] border border-[var(--public-line)] bg-white p-6">
          <div className="flex gap-3"><Skeleton className="h-12 w-12" rounded="lg" /><div className="flex-1 space-y-2"><Skeleton className="h-5 w-3/4" /><Skeleton className="h-4 w-1/2" /></div></div>
          <Skeleton className="mt-4 h-4 w-2/3" />
          <Skeleton className="mt-3 h-12 w-full" />
          <Skeleton className="mt-4 h-4 w-1/2" />
        </div>
      ))}
    </div>
  );
}

export const PartnersDirectory: React.FC = () => {
  const { partners, programs, publicDirectoryLoading, publicDirectoryError, refreshPublicDirectory } = useApp();
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [selectedType, setSelectedType] = useState('all');

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(searchQuery), 250);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const filteredPartners = useMemo(() => {
    return partners.filter((p) => {
      if (p.status !== 'approved') return false;
      const q = debouncedQuery.toLowerCase().trim();
      const matchSearch = !q || p.name.toLowerCase().includes(q) || p.sector.toLowerCase().includes(q) || p.city.toLowerCase().includes(q);
      const matchType = selectedType === 'all' || p.type === selectedType;
      return matchSearch && matchType;
    });
  }, [partners, debouncedQuery, selectedType]);

  return (
    <div className="pb-16 sm:pb-20">
      <section className="public-container pt-8 sm:pt-12">
        <Reveal className="public-surface-dark relative overflow-hidden rounded-[2rem] px-6 py-10 sm:px-10 sm:py-12">
          <div className="public-grid-pattern absolute inset-0 opacity-20" aria-hidden="true" />
          <div className="relative max-w-3xl">
            <p className="public-eyebrow !text-[#9ec8eb] before:bg-[#9ec8eb]">Direktori mitra</p>
            <h1 className="mt-4 font-[family-name:var(--font-display)] text-4xl font-bold tracking-tight text-white sm:text-5xl">Mitra terverifikasi di ekosistem PSA</h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#d5e4f0]">
              Organisasi, yayasan, korporasi, dan lembaga yang telah melalui peninjauan PSA untuk menyelenggarakan program kolaborasi secara bertanggung jawab.
            </p>
          </div>
        </Reveal>
      </section>

      <section className="public-container pt-8">
        <Reveal className="public-card p-4 sm:p-5">
          <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
            <label className="relative">
              <span className="sr-only">Cari mitra</span>
              <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--public-muted)]" aria-hidden="true" />
              <input type="search" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Cari organisasi, bidang, atau kota..." className="public-input !pl-11" />
            </label>
            <label>
              <span className="sr-only">Bentuk organisasi</span>
              <select value={selectedType} onChange={(e) => setSelectedType(e.target.value)} className="public-select sm:min-w-[240px]">
                <option value="all">Semua bentuk organisasi</option>
                <option value="corporate">Perusahaan (CSR)</option>
                <option value="foundation">Yayasan Nirlaba</option>
                <option value="community">Komunitas Sosial</option>
                <option value="university">Universitas / Kampus</option>
                <option value="school">Sekolah / Pendidikan</option>
              </select>
            </label>
          </div>
          <p className="mt-3 text-xs text-[var(--public-muted)]" aria-live="polite">Menampilkan <strong className="text-[var(--public-navy)]">{filteredPartners.length}</strong> mitra terverifikasi</p>
        </Reveal>
      </section>

      <section className="public-container pt-8">
        {publicDirectoryError ? (
          <ErrorState title="Direktori mitra gagal dimuat" description={publicDirectoryError} onRetry={() => void refreshPublicDirectory()} />
        ) : publicDirectoryLoading ? (
          <PartnersSkeleton />
        ) : filteredPartners.length === 0 ? (
          <EmptyState
            icon={<Building2 size={26} aria-hidden="true" />}
            title="Belum ada mitra yang sesuai"
            description="Coba ubah kata kunci atau filter bentuk organisasi untuk menemukan mitra lain."
            action={<Button variant="secondary" onClick={() => { setSearchQuery(''); setSelectedType('all'); }}>Reset pencarian</Button>}
          />
        ) : (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {filteredPartners.map((part, idx) => {
              const partnerPrograms = programs.filter((p) => p.partnerId === part.id && p.publishedStatus === 'published');
              const palette = typePalette[part.type] || 'from-slate-700 to-slate-500';
              return (
                <Reveal key={part.id} delay={Math.min(idx * 0.03, 0.18)}>
                  <Card interactive padding="md" className="flex h-full flex-col">
                    <div className="flex items-start gap-3">
                      <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${palette} font-[family-name:var(--font-display)] text-lg font-bold text-white shadow-sm`} aria-hidden="true">
                        {part.name.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="line-clamp-2 break-words font-[family-name:var(--font-display)] text-lg font-bold tracking-tight text-[var(--public-navy)]">{part.name}</h3>
                        <p className="mt-0.5 text-sm font-medium text-[var(--public-blue)]">{getOrgTypeLabel(part.type)}</p>
                        <div className="mt-2"><Badge tone="success"><ShieldCheck size={12} className="shrink-0" aria-hidden="true" /> Terverifikasi</Badge></div>
                      </div>
                    </div>

                    <div className="mt-4 flex items-center gap-2 text-sm text-[var(--public-muted)]">
                      <Briefcase size={14} className="shrink-0 text-[var(--public-muted)]" aria-hidden="true" />
                      <span className="min-w-0 break-words font-medium text-[var(--public-navy-soft)]">{part.sector || 'Bidang belum dicantumkan'}</span>
                    </div>
                    <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-[var(--public-muted)]">{part.description || 'Profil singkat mitra belum tersedia.'}</p>

                    <div className="mt-5 space-y-2 border-t border-[var(--public-line)] pt-4 text-sm text-[var(--public-muted)]">
                      <div className="flex items-center gap-2">
                        <MapPin size={14} className="shrink-0 text-[var(--public-muted)]" aria-hidden="true" />
                        <span className="min-w-0 break-words">{[part.city, part.province].filter(Boolean).join(', ') || 'Lokasi belum dicantumkan'}</span>
                      </div>
                      {part.website && (
                        <div className="flex min-w-0 items-center gap-2">
                          <Globe size={14} className="shrink-0 text-[var(--public-muted)]" aria-hidden="true" />
                          <a href={part.website} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 min-w-0 items-center gap-1 font-medium text-[var(--public-blue)] hover:underline">
                            <span className="truncate">{part.website.replace(/^https?:\/\//, '')}</span>
                            <ExternalLink size={12} className="shrink-0" aria-hidden="true" />
                            <span className="sr-only">(buka di tab baru)</span>
                          </a>
                        </div>
                      )}
                    </div>

                    <div className="mt-auto pt-4 text-sm">
                      <span className="inline-flex items-center gap-2 rounded-full bg-[var(--public-surface-alt)] px-3 py-1.5 text-[var(--public-muted)]">
                        <Building2 size={14} aria-hidden="true" className="text-[var(--public-blue)]" />
                        Program aktif: <strong className="font-[family-name:var(--font-display)] text-[var(--public-navy)]">{partnerPrograms.length}</strong>
                      </span>
                    </div>
                  </Card>
                </Reveal>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
