'use client';

import React, { useCallback, useEffect, useState } from 'react';
import type { Program } from '../../types';
import { EXECUTION_STATUS_LABELS } from '../../lib/execution-status';
import { formatDateTime } from '../../lib/format-date-time';
import { Modal } from '../common/Modal';
import { Badge, Button, Skeleton } from '../ui';

type Report = { id: string; file_name: string; notes: string | null; status: string; review_notes: string | null; created_at: string };
const REPORT_STATUS: Record<string, { label: string; tone: 'blue' | 'success' | 'warning' }> = {
  submitted: { label: 'Menunggu review', tone: 'blue' },
  approved: { label: 'Disetujui', tone: 'success' },
  revision_required: { label: 'Perlu revisi', tone: 'warning' },
};

interface Props { program: Program | null; onClose: () => void; onChanged: () => Promise<void> }

export function ProgramCompletionModal({ program, onClose, onChanged }: Props) {
  const programId = program?.id;
  const [reports, setReports] = useState<Report[] | null>(null);
  const [revisingId, setRevisingId] = useState('');
  const [reviewNotes, setReviewNotes] = useState('');
  const [mode, setMode] = useState<'completed' | 'canceled' | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!programId) return;
    try {
      const response = await fetch(`/api/admin/programs/${encodeURIComponent(programId)}/reports`, { cache: 'no-store' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Laporan program gagal dimuat.');
      setReports(data.reports || []);
    } catch (reason) {
      setReports([]);
      setError(reason instanceof Error ? reason.message : 'Laporan program gagal dimuat.');
    }
  }, [programId]);

  useEffect(() => {
    setReports(null); setRevisingId(''); setReviewNotes(''); setMode(null); setAnnouncement(''); setError('');
    void load();
  }, [load]);

  if (!program) return null;
  const status = program.executionStatus || 'planned';
  const isFinal = status === 'completed' || status === 'canceled';

  const run = async (action: () => Promise<void>) => {
    setBusy(true); setError('');
    try { await action(); } catch (reason) { setError(reason instanceof Error ? reason.message : 'Aksi gagal diproses.'); }
    finally { setBusy(false); }
  };
  const send = async (path: string, payload: Record<string, unknown>) => {
    const response = await fetch(`/api/admin/programs/${encodeURIComponent(program.id)}${path}`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || 'Perubahan gagal disimpan.');
  };
  const reviewReport = (reportId: string, nextStatus: 'approved' | 'revision_required') => run(async () => {
    await send('/reports', { reportId, status: nextStatus, notes: nextStatus === 'revision_required' ? reviewNotes.trim() : '' });
    setRevisingId(''); setReviewNotes('');
    await load();
  });
  const openReport = (reportId: string) => run(async () => {
    const response = await fetch(`/api/admin/programs/${encodeURIComponent(program.id)}/reports/${encodeURIComponent(reportId)}/download`, { cache: 'no-store' });
    const data = await response.json();
    if (!response.ok || !data.url) throw new Error(data.error || 'Tautan laporan gagal dibuat.');
    window.open(data.url, '_blank', 'noopener,noreferrer');
  });
  const finalize = () => run(async () => {
    await send('', { executionStatus: mode, notes: announcement.trim() });
    await onChanged();
    onClose();
  });

  return (
    <Modal isOpen onClose={() => { if (!busy) onClose(); }} title="Laporan dan penyelesaian" subtitle={program.title}>
      <div className="space-y-5 text-sm">
        <p>Tahap saat ini: <strong>{EXECUTION_STATUS_LABELS[status] || status}</strong></p>
        {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-rose-700">{error}</p>}

        <section className="space-y-3" aria-label="Laporan mitra">
          <h3 className="font-bold text-[var(--public-navy)]">Laporan mitra</h3>
          {reports === null ? <Skeleton className="h-20 w-full" /> : reports.length === 0 ? (
            <p className="text-[var(--public-muted)]">Mitra belum mengirim laporan. Laporan bisa dikirim sejak tahap Sedang berlangsung.</p>
          ) : reports.map(report => (
            <article key={report.id} className="space-y-3 rounded-xl border border-[var(--public-line)] p-3">
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" disabled={busy} onClick={() => void openReport(report.id)} className="break-all text-left font-semibold underline disabled:opacity-50">{report.file_name}</button>
                <Badge tone={REPORT_STATUS[report.status]?.tone || 'neutral'}>{REPORT_STATUS[report.status]?.label || report.status}</Badge>
                <span className="text-xs text-[var(--public-muted)]">{formatDateTime(report.created_at)}</span>
              </div>
              {report.notes && <p className="whitespace-pre-wrap">{report.notes}</p>}
              {report.review_notes && <p className="whitespace-pre-wrap text-amber-800">Catatan revisi: {report.review_notes}</p>}
              {report.status === 'submitted' && !isFinal && (revisingId === report.id ? (
                <div className="space-y-2">
                  <label className="block font-semibold">Catatan revisi untuk mitra
                    <textarea className="public-input mt-2 min-h-[80px] w-full" maxLength={3000} value={reviewNotes} onChange={event => setReviewNotes(event.target.value)} />
                  </label>
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" loading={busy} disabled={!reviewNotes.trim()} onClick={() => void reviewReport(report.id, 'revision_required')}>Kirim permintaan revisi</Button>
                    <Button size="sm" variant="secondary" disabled={busy} onClick={() => setRevisingId('')}>Batal</Button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" loading={busy} onClick={() => void reviewReport(report.id, 'approved')}>Setujui laporan</Button>
                  <Button size="sm" variant="secondary" disabled={busy} onClick={() => { setReviewNotes(''); setRevisingId(report.id); }}>Minta revisi</Button>
                </div>
              ))}
            </article>
          ))}
        </section>

        {!isFinal && (
          <section className="space-y-3 border-t border-[var(--public-line)] pt-4" aria-label="Penyelesaian program">
            <h3 className="font-bold text-[var(--public-navy)]">Penyelesaian program</h3>
            {status !== 'pending_completion' && <p className="text-[var(--public-muted)]">Program bisa ditandai selesai setelah mitra memilih tahap Menunggu verifikasi selesai.</p>}
            {mode === null ? (
              <div className="flex flex-wrap gap-2">
                {status === 'pending_completion' && <Button size="sm" disabled={busy} onClick={() => { setAnnouncement(''); setMode('completed'); }}>Tandai selesai</Button>}
                <Button size="sm" variant="danger" disabled={busy} onClick={() => { setAnnouncement(''); setMode('canceled'); }}>Batalkan program</Button>
              </div>
            ) : (
              <div className="space-y-3">
                <label className="block font-semibold">{mode === 'completed' ? 'Pengumuman penutup (opsional)' : 'Alasan pembatalan'}
                  <textarea className="public-input mt-2 min-h-[80px] w-full" maxLength={4000} value={announcement} onChange={event => setAnnouncement(event.target.value)} />
                </label>
                <p className="text-xs text-[var(--public-muted)]">Teks ini tampil di halaman publik program. Status {mode === 'completed' ? 'selesai' : 'dibatalkan'} tidak bisa diubah lagi.</p>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant={mode === 'canceled' ? 'danger' : 'primary'} loading={busy} disabled={mode === 'canceled' && !announcement.trim()} onClick={() => void finalize()}>{mode === 'completed' ? 'Ya, tandai selesai' : 'Ya, batalkan program'}</Button>
                  <Button size="sm" variant="secondary" disabled={busy} onClick={() => setMode(null)}>Kembali</Button>
                </div>
              </div>
            )}
          </section>
        )}
      </div>
    </Modal>
  );
}
