'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, CalendarDays, MapPin, Users, CheckCircle2, Info } from 'lucide-react';
import type { Program } from '@/src/types';
import { VolunteerApplyModal } from '@/src/components/volunteer/VolunteerApplyModal';
import { useApp } from '@/src/context/AppContext';
import { Reveal } from './ui/Reveal';
import { getCategoryStyle } from './ui/category';
import { ProgramPointsSlot } from './ui/ProgramPointsSlot';

const executionLabels: Record<string, string> = {
  planned: 'Segera dibuka', registration_open: 'Pendaftaran dibuka', registration_closed: 'Pendaftaran ditutup',
  selection: 'Seleksi peserta', participants_announced: 'Pengumuman peserta', preparing: 'Persiapan kegiatan',
  ongoing: 'Sedang berlangsung', pending_completion: 'Menunggu verifikasi selesai', completed: 'Selesai', canceled: 'Dibatalkan',
};

export function PublicProgramDetail({ program }: { program: Program }) {
  const { role } = useApp();
  const [applying, setApplying] = useState(false);
  const workspacePath = role === 'admin' ? '/admin/program' : role === 'partner' ? '/mitra/program' : null;
  const closed = program.publishedStatus !== 'published'
    || ['registration_closed', 'selection', 'participants_announced', 'preparing', 'ongoing', 'pending_completion', 'completed', 'canceled'].includes(program.executionStatus || '')
    || program.deadline < new Date().toISOString().slice(0, 10)
    || (program.targetQuota > 0 && program.enrolledCount >= program.targetQuota);
  const style = getCategoryStyle(program.category);
  const CategoryIcon = style.Icon;

  return (
    <div className="pb-16 sm:pb-20">
      <section className="public-container pt-8 sm:pt-12">
        <Reveal>
          <Link href="/program" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-[var(--public-blue)] hover:text-[#245f9b]">
            <ArrowLeft size={16} aria-hidden="true" /> Kembali ke katalog program
          </Link>
        </Reveal>

        <article className="mt-5 overflow-hidden rounded-[2rem] border border-[#d7e4ee] bg-white shadow-[0_18px_44px_-32px_rgba(11,34,56,0.32)]">
          <Reveal className="relative bg-slate-100">
            <img src={program.image} alt={program.title} className="max-h-[460px] w-full object-cover" />
            <div className="absolute left-4 top-4 flex flex-wrap gap-2 sm:left-6 sm:top-6">
              <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${style.chip}`}>
                <CategoryIcon size={13} aria-hidden="true" /> {program.category}
              </span>
              <span className="rounded-full bg-[#0b2238]/80 px-3 py-1 text-xs font-semibold text-white backdrop-blur-sm">{program.format.toUpperCase()}</span>
            </div>
            <ProgramPointsSlot />
          </Reveal>

          <div className="space-y-8 p-6 sm:p-8 lg:p-10">
            <Reveal>
              <p className="text-sm font-medium text-[#60798d]">Diselenggarakan oleh <strong className="text-[var(--public-navy)]">{program.partnerName}</strong></p>
              <h1 className="mt-2 font-[family-name:var(--font-display)] text-3xl font-bold tracking-tight text-[var(--public-navy)] sm:text-4xl lg:text-5xl">{program.title}</h1>
              <p className="mt-4 max-w-3xl text-base leading-relaxed text-[#476276]">{program.summary}</p>
            </Reveal>

            <Reveal className="grid gap-3 rounded-2xl border border-[#d7e4ee] bg-[#f7fbff] p-5 sm:grid-cols-2" aria-label="Informasi program">
              <p className="flex items-start gap-2 text-sm text-[#476276]"><CalendarDays size={17} className="mt-0.5 shrink-0 text-[var(--public-blue)]" aria-hidden="true" /><span><strong className="text-[var(--public-navy)]">Jadwal:</strong> {program.schedule}<br />{program.startDate} – {program.endDate}</span></p>
              <p className="flex items-start gap-2 text-sm text-[#476276]"><MapPin size={17} className="mt-0.5 shrink-0 text-[var(--public-blue)]" aria-hidden="true" /><span><strong className="text-[var(--public-navy)]">Lokasi:</strong> {program.city ? `${program.city}, ${program.province || ''}` : 'Daring'}{program.address ? ` · ${program.address}` : ''}</span></p>
              <p className="flex items-start gap-2 text-sm text-[#476276]"><Users size={17} className="mt-0.5 shrink-0 text-[var(--public-blue)]" aria-hidden="true" /><span><strong className="text-[var(--public-navy)]">Pendaftar:</strong> {program.enrolledCount} / {program.targetQuota > 0 ? program.targetQuota : 'Tidak dibatasi'}</span></p>
              <p className="text-sm text-[#476276]"><strong className="text-[var(--public-navy)]">Batas pendaftaran:</strong> {program.deadline}</p>
            </Reveal>

            <Reveal className="rounded-2xl border border-blue-100 bg-blue-50/60 p-5 sm:p-6">
              <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[var(--public-blue)]">Status program</p>
              <h2 className="mt-1 font-[family-name:var(--font-display)] text-xl font-bold text-[var(--public-navy)]">
                {program.publishedStatus === 'closed' ? 'Pendaftaran ditutup oleh Admin' : executionLabels[program.executionStatus || 'planned']}
              </h2>
              {program.publicAnnouncement && <p className="mt-2 text-sm leading-relaxed text-[#476276]">{program.publicAnnouncement}</p>}
              {program.publicTimeline?.length ? (
                <ol className="mt-4 space-y-3 border-l border-blue-200 pl-4">
                  {program.publicTimeline.map((item, index) => (
                    <li key={`${item.createdAt}-${index}`} className="text-sm text-[#476276]">
                      <time className="mr-2 text-xs font-medium text-[#60798d]" dateTime={item.createdAt}>{new Date(item.createdAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}</time>
                      {item.announcement || executionLabels[item.status] || item.status}
                    </li>
                  ))}
                </ol>
              ) : <p className="mt-2 text-sm text-[#60798d]">Belum ada pembaruan status publik.</p>}
            </Reveal>

            <Reveal>
              <h2 className="font-[family-name:var(--font-display)] text-xl font-bold text-[var(--public-navy)]">Deskripsi program</h2>
              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-[#476276] sm:text-base">{program.description}</p>
            </Reveal>

            {program.objectives.length > 0 && (
              <Reveal>
                <h2 className="font-[family-name:var(--font-display)] text-xl font-bold text-[var(--public-navy)]">Tujuan dan capaian</h2>
                <ul className="mt-3 space-y-2">
                  {program.objectives.map((item, index) => (
                    <li key={index} className="flex items-start gap-2 text-sm text-[#476276] sm:text-base">
                      <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-[var(--public-blue)]" aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </Reveal>
            )}

            <Reveal className="grid gap-5 sm:grid-cols-2">
              <div className="public-card p-5 sm:p-6">
                <h2 className="font-[family-name:var(--font-display)] text-lg font-bold text-[var(--public-navy)]">Persyaratan relawan</h2>
                <ul className="mt-3 space-y-1.5 text-sm text-[#476276]">
                  {program.requirements.map((item, index) => <li key={index} className="flex gap-2"><span className="text-[var(--public-blue)]">•</span><span>{item}</span></li>)}
                </ul>
              </div>
              <div className="public-card p-5 sm:p-6">
                <h2 className="font-[family-name:var(--font-display)] text-lg font-bold text-[var(--public-navy)]">Aksesibilitas</h2>
                <div className="mt-3 flex items-start gap-2 text-sm text-[#476276]">
                  <Info size={16} className="mt-0.5 shrink-0 text-[var(--public-blue)]" aria-hidden="true" />
                  <p>{program.accessibilityInfo || 'Hubungi penyelenggara untuk informasi aksesibilitas.'}</p>
                </div>
                <p className="mt-4 text-sm text-[#60798d]">Narahubung: <strong className="text-[var(--public-navy)]">{program.picName}</strong> ({program.picContact})</p>
              </div>
            </Reveal>

            <Reveal className="flex flex-col gap-4 border-t border-[#dce8f1] pt-6 sm:flex-row sm:items-center sm:justify-between">
              {workspacePath ? (
                <>
                  <p className="text-sm text-[#557086]">Anda melihat detail publik program ini. Pengelolaan tersedia di workspace Anda.</p>
                  <Link href={workspacePath} className="public-btn-primary !rounded-xl">Buka pengelolaan program</Link>
                </>
              ) : (
                <>
                  <p className="text-sm text-[#557086]">Pendaftaran tidak memerlukan akun. Konfirmasi dikirim ke email yang Anda cantumkan.</p>
                  <button type="button" disabled={closed} onClick={() => setApplying(true)} className="public-btn-primary !rounded-xl disabled:cursor-not-allowed disabled:opacity-55 disabled:shadow-none">
                    {closed ? 'Pendaftaran ditutup' : 'Daftar sebagai relawan'}
                  </button>
                </>
              )}
            </Reveal>
          </div>
        </article>
      </section>

      {!workspacePath && (
        <VolunteerApplyModal
          program={program}
          isOpen={applying}
          onClose={() => setApplying(false)}
          onSuccess={status => {
            alert(status === 'sent' ? 'Pendaftaran tersimpan dan Gmail menerima email konfirmasi.' : status === 'unknown' ? 'Pendaftaran tersimpan, tetapi status email belum dapat dipastikan. Admin dapat memeriksa riwayat follow-up.' : 'Pendaftaran tersimpan, tetapi email konfirmasi gagal dikirim. Admin dapat menindaklanjuti melalui Follow-up Email.');
            setApplying(false);
          }}
        />
      )}
    </div>
  );
}
