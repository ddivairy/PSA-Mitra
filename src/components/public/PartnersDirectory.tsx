'use client';

import React, { useMemo, useState } from 'react';
import { Search, ShieldCheck, Globe, MapPin, Briefcase, Building2, ExternalLink } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Reveal } from './ui/Reveal';

export const PartnersDirectory: React.FC = () => {
  const { partners, programs } = useApp();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState('all');

  const filteredPartners = useMemo(() => {
    return partners.filter((p) => {
      if (p.status !== 'approved') return false;
      const q = searchQuery.toLowerCase().trim();
      const matchSearch = !q || p.name.toLowerCase().includes(q) || p.sector.toLowerCase().includes(q) || p.city.toLowerCase().includes(q);
      const matchType = selectedType === 'all' || p.type === selectedType;
      return matchSearch && matchType;
    });
  }, [partners, searchQuery, selectedType]);

  const getOrgTypeLabel = (t: string) => {
    switch (t) {
      case 'corporate': return 'Perusahaan / CSR';
      case 'foundation': return 'Yayasan Nirlaba';
      case 'community': return 'Komunitas Sosial';
      case 'university': return 'Universitas / Kampus';
      case 'school': return 'Sekolah / Pendidikan';
      default: return 'Institusi / Lembaga';
    }
  };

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
              <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6b8294]" aria-hidden="true" />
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
        </Reveal>
      </section>

      <section className="public-container pt-8">
        {filteredPartners.length === 0 ? (
          <Reveal className="public-card px-6 py-14 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#eef5fc] text-[var(--public-blue)]"><Building2 size={26} aria-hidden="true" /></div>
            <h2 className="mt-5 font-[family-name:var(--font-display)] text-2xl font-bold text-[var(--public-navy)]">Belum ada mitra yang sesuai</h2>
            <p className="mt-2 text-sm text-[#557086]">Coba ubah kata kunci atau filter bentuk organisasi.</p>
          </Reveal>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {filteredPartners.map((part, idx) => {
              const partnerPrograms = programs.filter((p) => p.partnerId === part.id && p.publishedStatus === 'published');
              return (
                <Reveal key={part.id} delay={Math.min(idx * 0.03, 0.18)} className="public-card public-card-interactive flex h-full flex-col p-6">
                  <div className="flex items-start gap-3">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[linear-gradient(150deg,var(--public-navy)_0%,var(--public-blue)_100%)] font-[family-name:var(--font-display)] text-lg font-bold text-white shadow-sm" aria-hidden="true">
                      {part.name.charAt(0)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="line-clamp-2 break-words font-[family-name:var(--font-display)] text-lg font-bold tracking-tight text-[var(--public-navy)]">{part.name}</h3>
                      <p className="mt-0.5 text-sm font-medium text-[var(--public-blue)]">{getOrgTypeLabel(part.type)}</p>
                      <span className="mt-2 inline-flex max-w-full items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                        <ShieldCheck size={12} className="shrink-0" aria-hidden="true" /> <span className="truncate">Terverifikasi</span>
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center gap-2 text-sm text-[#557086]">
                    <Briefcase size={14} className="shrink-0 text-[#6b8294]" aria-hidden="true" />
                    <span className="min-w-0 break-words font-medium text-[#35546a]">{part.sector}</span>
                  </div>
                  <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-[#557086]">{part.description}</p>

                  <div className="mt-5 space-y-2 border-t border-[#dce8f1] pt-4 text-sm text-[#557086]">
                    <div className="flex items-center gap-2">
                      <MapPin size={14} className="shrink-0 text-[#6b8294]" aria-hidden="true" />
                      <span className="min-w-0 break-words">{part.city}, {part.province}</span>
                    </div>
                    {part.website && (
                      <div className="flex min-w-0 items-center gap-2">
                        <Globe size={14} className="shrink-0 text-[#6b8294]" aria-hidden="true" />
                        <a href={part.website} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 min-w-0 items-center gap-1 font-medium text-[var(--public-blue)] hover:underline">
                          <span className="truncate">{part.website.replace(/^https?:\/\//, '')}</span>
                          <ExternalLink size={12} className="shrink-0" aria-hidden="true" />
                          <span className="sr-only">(buka di tab baru)</span>
                        </a>
                      </div>
                    )}
                  </div>

                  <div className="mt-auto pt-4 text-sm">
                    <span className="text-[#557086]">Program aktif: <strong className="font-[family-name:var(--font-display)] text-[var(--public-navy)]">{partnerPrograms.length}</strong></span>
                  </div>
                </Reveal>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
