'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, CalendarDays, MapPin, Users, CheckCircle2, Info, Building2, Clock3, Calendar, Target, ListChecks, Accessibility } from 'lucide-react';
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
  return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(ty, tm - 1, td)) / 86400000);
}

export function PublicProgramDetail({ program }: { program: Program }) {
  const { role } = useApp();
  const [applying, setApplying] = useState(false);
  const [todayStr, setTodayStr] = useState<string | null>(null);
  useEffect(() => { setTodayStr(new Date().toISOString().slice(0, 10)); }, []);

  const workspacePath = role === 'admin' ? '/admin/program' : role === 'partner' ? '/mitra/program' : null;
  const isFull = program.targetQuota > 0 && program.enrolledCount >= program.targetQuota;
  const isExecutionClosed = program.publishedStatus !== 'published' || ['registration_closed', 'selection', 'participants_announced', 'preparing', 'ongoing', 'pending_completion', 'completed', 'canceled'].includes(program.executionStatus || '');
  const isDeadlinePassed = todayStr !== null && program.deadline < todayStr;
  const closed = isExecutionClosed || isDeadlinePassed || isFull;
  const style = getCategoryStyle(program.category);
  const CategoryIcon = style.Icon;
  const days = daysUntil(program.deadline, todayStr);
  const quotaPct = program.targetQuota > 0 ? Math.min(100, Math.round((program.enrolledCount / program.targetQuota) * 100)) : 0;
  const quotaText = program.targetQuota > 0 ? `${program.enrolledCount} / ${program.targetQuota} terisi` : `${program.enrolledCount} pendaftar · Kuota terbuka`;
  const deadlineText = days === null ? program.deadline : days < 0 ? `${program.deadline} (berakhir)` : days === 0 ? `${program.deadline} (hari ini)` : `${program.deadline} (${days} hari lagi)`;
  const statusLabel = program.publishedStatus === 'closed' ? 'Pendaftaran ditutup oleh Admin' : executionLabels[program.executionStatus || 'planned'];
  const canPublicApply = !workspacePath;

  return (
    <div className="pb-28 sm:pb-20">
      <section className="public-container pt-8 sm:pt-12">
        <Reveal>
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-sm">
            <Link href="/program" className="inline-flex min-h-11 items-center gap-2 font-semibold text-[var(--public-blue)] hover:text-[#245f9b]"><ArrowLeft size={16} aria-hidden="true" /> Kembali ke katalog</Link>
            <span className="text-[#9ab0bf]" aria-hidden="true">/</span>
            <span className="truncate text-[var(--public-muted)]">{program.title}</span>
          </nav>
        </Reveal>

        <article className="mt-5 overflow-hidden rounded-[2rem] border border-[var(--public-line)] bg-white shadow-[0_18px_44px_-32px_rgba(11,34,56,0.32)]">
          <Reveal className="relative bg-slate-100">
            {program.image ? (
              <img src={program.image} alt={program.title} width={1600} height={900} className="max-h-[460px] w-full object-cover" loading="eager" decoding="async" />
            ) : (
              <div className="flex min-h-[280px] items-center justify-center bg-[linear-gradient(135deg,#e8f2fc,#f7fbff)] px-6 text-center">
                <div><CategoryIcon size={42} className="mx-auto text-[var(--public-blue)]" aria-hidden="true" /><p className="mt-3 font-[family-name:var(--font-display)] text-lg font-semibold text-[var(--public-navy)]">Foto program belum tersedia</p></div>
              </div>
            )}
            <div className="absolute left-4 top-4 flex flex-wrap gap-2 sm:left-6 sm:top-6">
              <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${style.chip}`}><CategoryIcon size={13} aria-hidden="true" /> {program.category}</span>
              <span className="rounded-full bg-[#0b2238]/80 px-3 py-1 text-xs font-semibold text-white backdrop-blur-sm">{program.format.toUpperCase()}</span>
            </div>
            <ProgramPointsSlot />
          </Reveal>

          <div className="space-y-8 p-6 sm:p-8 lg:p-10">
            <Reveal>
              <p className="text-sm font-medium text-[var(--public-muted)]">Diselenggarakan oleh <strong className="text-[var(--public-navy)]">{program.partnerName}</strong></p>
              <h1 className="mt-2 font-[family-name:var(--font-display)] text-3xl font-bold tracking-tight text-[var(--public-navy)] sm:text-4xl lg:text-5xl">{program.title}</h1>
              <p className="mt-4 max-w-3xl text-base leading-relaxed text-[var(--public-muted)]">{program.summary}</p>
            </Reveal>

            <Reveal className="grid gap-4 lg:grid-cols-12">
              <div className="rounded-2xl border border-[var(--public-line)] bg-[#f7fbff] p-5 sm:p-6 lg:col-span-7" aria-label="Ringkasan program">
                <h2 className="font-[family-name:var(--font-display)] text-lg font-bold text-[var(--public-navy)]">Ringkasan program</h2>
                <dl className="mt-4 grid gap-4 sm:grid-cols-2 text-sm text-[var(--public-muted)]">
                  <div className="flex gap-2"><Building2 size={17} className="mt-0.5 shrink-0 text-[var(--public-blue)]" aria-hidden="true" /><div><dt className="font-semibold text-[var(--public-navy)]">Mitra</dt><dd>{program.partnerName}</dd></div></div>
                  <div className="flex gap-2"><CategoryIcon size={17} className="mt-0.5 shrink-0 text-[var(--public-blue)]" aria-hidden="true" /><div><dt className="font-semibold text-[var(--public-navy)]">Kategori & format</dt><dd>{program.category} · {program.format.toUpperCase()}</dd></div></div>
                  <div className="flex gap-2"><MapPin size={17} className="mt-0.5 shrink-0 text-[var(--public-blue)]" aria-hidden="true" /><div><dt className="font-semibold text-[var(--public-navy)]">Lokasi</dt><dd>{program.city ? `${program.city}, ${program.province || ''}` : 'Daring / fleksibel'}{program.address ? ` · ${program.address}` : ''}</dd></div></div>
                  <div className="flex gap-2"><CalendarDays size={17} className="mt-0.5 shrink-0 text-[var(--public-blue)]" aria-hidden="true" /><div><dt className="font-semibold text-[var(--public-navy)]">Tanggal & jadwal</dt><dd>{program.startDate} - {program.endDate}<br /><span className="text-[var(--public-muted)]">{program.schedule || 'Jadwal akan diinformasikan penyelenggara.'}</span></dd></div></div>
                  <div className="flex gap-2"><Clock3 size={17} className="mt-0.5 shrink-0 text-rose-600" aria-hidden="true" /><div><dt className="font-semibold text-[var(--public-navy)]">Deadline</dt><dd>{deadlineText}</dd></div></div>
                  <div className="flex gap-2"><Users size={17} className="mt-0.5 shrink-0 text-[var(--public-blue)]" aria-hidden="true" /><div><dt className="font-semibold text-[var(--public-navy)]">Status pendaftaran</dt><dd>{statusLabel}</dd></div></div>
                </dl>
              </div>

              <div className="public-card p-5 sm:p-6 lg:col-span-5">
                <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[var(--public-blue)]">Kuota relawan</p>
                <p className="mt-2 font-[family-name:var(--font-display)] text-3xl font-bold text-[var(--public-navy)]">{quotaText}</p>
                {program.targetQuota > 0 ? (
                  <>
                    <div className="mt-4 h-3 overflow-hidden rounded-full bg-[#e5eff8]" role="progressbar" aria-valuenow={program.enrolledCount} aria-valuemin={0} aria-valuemax={program.targetQuota} aria-label="Kuota terisi">
                      <div className="h-full rounded-full bg-[linear-gradient(90deg,#3479c5,#5d9fdc)]" style={{ width: `${quotaPct}%` }} />
                    </div>
                    <p className="mt-2 text-sm text-[var(--public-muted)]">{quotaPct}% kuota terisi{isFull ? ' · kuota penuh' : ''}</p>
                  </>
                ) : <p className="mt-3 text-sm text-[var(--public-muted)]">Program ini terbuka tanpa batas kuota tetap.</p>}
                <div className="mt-5 rounded-xl border border-[var(--public-line)] bg-[#f7fbff] p-4 text-sm text-[var(--public-muted)]">
                  <p className="font-semibold text-[var(--public-navy)]">Narahubung</p>
                  <p className="mt-1">{program.picName || 'Belum dicantumkan'}</p>
                  <p className="text-[var(--public-muted)]">{program.picContact || 'Kontak akan diinformasikan oleh penyelenggara.'}</p>
                </div>
              </div>
            </Reveal>

            <Reveal className="rounded-2xl border border-blue-100 bg-blue-50/60 p-5 sm:p-6">
              <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[var(--public-blue)]">Status program</p>
              <h2 className="mt-1 font-[family-name:var(--font-display)] text-xl font-bold text-[var(--public-navy)]">{statusLabel}</h2>
              {program.publicAnnouncement ? <p className="mt-2 text-sm leading-relaxed text-[var(--public-muted)]">{program.publicAnnouncement}</p> : <p className="mt-2 text-sm text-[var(--public-muted)]">Belum ada pengumuman publik tambahan.</p>}
              {program.publicTimeline?.length ? (
                <ol className="mt-4 space-y-3 border-l border-blue-200 pl-4">
                  {program.publicTimeline.map((item, index) => (
                    <li key={`${item.createdAt}-${index}`} className="text-sm text-[var(--public-muted)]"><time className="mr-2 text-xs font-medium text-[var(--public-muted)]" dateTime={item.createdAt}>{formatIsoDate(item.createdAt)}</time>{item.announcement || executionLabels[item.status] || item.status}</li>
                  ))}
                </ol>
              ) : null}
            </Reveal>

            <Reveal>
              <h2 className="flex items-center gap-2 font-[family-name:var(--font-display)] text-xl font-bold text-[var(--public-navy)]"><Info size={20} className="text-[var(--public-blue)]" aria-hidden="true" /> Deskripsi program</h2>
              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-[var(--public-muted)] sm:text-base">{program.description || 'Deskripsi program belum tersedia.'}</p>
            </Reveal>

            <Reveal>
              <h2 className="flex items-center gap-2 font-[family-name:var(--font-display)] text-xl font-bold text-[var(--public-navy)]"><Target size={20} className="text-[var(--public-blue)]" aria-hidden="true" /> Tujuan dan capaian</h2>
              {program.objectives?.length ? (
                <ul className="mt-3 space-y-2">{program.objectives.map((item, index) => <li key={index} className="flex items-start gap-2 text-sm text-[var(--public-muted)] sm:text-base"><CheckCircle2 size={17} className="mt-0.5 shrink-0 text-[var(--public-blue)]" aria-hidden="true" /><span>{item}</span></li>)}</ul>
              ) : <p className="mt-3 rounded-xl border border-dashed border-[var(--public-line)] bg-[#f7fbff] p-4 text-sm text-[var(--public-muted)]">Tujuan dan capaian program akan diinformasikan oleh penyelenggara.</p>}
            </Reveal>

            <Reveal className="grid gap-5 lg:grid-cols-2">
              <div className="public-card p-5 sm:p-6">
                <h2 className="flex items-center gap-2 font-[family-name:var(--font-display)] text-lg font-bold text-[var(--public-navy)]"><ListChecks size={18} className="text-[var(--public-blue)]" aria-hidden="true" /> Persyaratan relawan</h2>
                {program.requirements?.length ? (
                  <ul className="mt-3 space-y-1.5 text-sm text-[var(--public-muted)]">{program.requirements.map((item, index) => <li key={index} className="flex gap-2"><span className="text-[var(--public-blue)]">•</span><span>{item}</span></li>)}</ul>
                ) : <p className="mt-3 text-sm text-[var(--public-muted)]">Belum ada persyaratan khusus yang dicantumkan. Hubungi narahubung untuk informasi.</p>}
              </div>
              <div className="public-card p-5 sm:p-6">
                <h2 className="flex items-center gap-2 font-[family-name:var(--font-display)] text-lg font-bold text-[var(--public-navy)]"><Accessibility size={18} className="text-[var(--public-blue)]" aria-hidden="true" /> Aksesibilitas & jadwal</h2>
                <p className="mt-3 text-sm leading-relaxed text-[var(--public-muted)]">{program.accessibilityInfo || 'Informasi aksesibilitas belum dicantumkan. Hubungi penyelenggara untuk kebutuhan akses khusus.'}</p>
                <div className="mt-4 rounded-xl bg-[#f7fbff] p-4 text-sm text-[var(--public-muted)]">
                  <p><strong className="text-[var(--public-navy)]">Jadwal:</strong> {program.schedule || 'Belum diinformasikan'}</p>
                  <p className="mt-1"><strong className="text-[var(--public-navy)]">Periode:</strong> {program.startDate} - {program.endDate}</p>
                </div>
              </div>
            </Reveal>

            <Reveal className="public-card p-5 sm:p-6">
              <h2 className="flex items-center gap-2 font-[family-name:var(--font-display)] text-lg font-bold text-[var(--public-navy)]"><Building2 size={18} className="text-[var(--public-blue)]" aria-hidden="true" /> Mitra pelaksana</h2>
              <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-semibold text-[var(--public-navy)]">{program.partnerName}</p>
                  <p className="mt-1 text-sm text-[var(--public-muted)]">Program ini dikelola oleh mitra terverifikasi PSA. Lihat profil mitra lain di direktori publik.</p>
                </div>
                <Link href="/mitra-terdaftar" className="public-btn-secondary !min-h-11 !rounded-xl !px-4 !py-2.5 sm:shrink-0">Lihat direktori mitra</Link>
              </div>
            </Reveal>

            <Reveal className="hidden flex-col gap-4 border-t border-[var(--public-line)] pt-6 sm:flex sm:flex-row sm:items-center sm:justify-between">
              {workspacePath ? (
                <>
                  <p className="text-sm text-[var(--public-muted)]">Anda melihat detail publik program ini. Pengelolaan tersedia di workspace Anda.</p>
                  <Link href={workspacePath} className="public-btn-primary !rounded-xl">Buka pengelolaan program</Link>
                </>
              ) : (
                <>
                  <p className="text-sm text-[var(--public-muted)]">Pendaftaran tidak memerlukan akun. Konfirmasi dikirim ke email yang Anda cantumkan.</p>
                  <button type="button" disabled={closed} onClick={() => setApplying(true)} className="public-btn-primary !rounded-xl disabled:cursor-not-allowed disabled:opacity-55 disabled:shadow-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--public-focus)]">
                    {closed ? 'Pendaftaran ditutup' : 'Daftar sebagai relawan'}
                  </button>
                </>
              )}
            </Reveal>
          </div>
        </article>
      </section>

      {canPublicApply && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--public-line)] bg-white/95 px-4 py-3 shadow-[0_-8px_24px_rgba(11,34,56,0.08)] backdrop-blur sm:hidden">
          <div className="mx-auto flex max-w-lg items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-[var(--public-navy)]">{closed ? 'Pendaftaran tidak tersedia' : 'Siap berkontribusi?'}</p>
              <p className="truncate text-xs text-[var(--public-muted)]">{isFull ? 'Kuota penuh' : isDeadlinePassed ? 'Batas pendaftaran berakhir' : isExecutionClosed ? statusLabel : quotaText}</p>
            </div>
            <button type="button" disabled={closed} onClick={() => setApplying(true)} className="public-btn-primary !min-h-11 !shrink-0 !rounded-xl !px-4 disabled:cursor-not-allowed disabled:opacity-55 disabled:shadow-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--public-focus)]">
              {closed ? 'Ditutup' : 'Lamar'}
            </button>
          </div>
        </div>
      )}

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
