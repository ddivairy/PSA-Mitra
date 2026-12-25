'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ClipboardCheck, Eye, Pencil, Search, SlidersHorizontal } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Modal } from '../common/Modal';
import { ProgramCompletionModal } from './ProgramCompletionModal';
import { EXECUTION_STATUS_LABELS } from '../../lib/execution-status';
import { Badge, Button, Card, EmptyState, ErrorState, Skeleton, TextField } from '../ui';
import type { Program, ProposalStatus, PublicationStatus, ProgramCategory, ProgramFormat } from '../../types';

const PROPOSAL_OPTIONS: Array<{ value: 'all' | ProposalStatus; label: string }> = [
  { value: 'all', label: 'Semua proposal' },
  { value: 'draft', label: 'Draft' },
  { value: 'submitted', label: 'Diajukan' },
  { value: 'under_review', label: 'Dalam peninjauan' },
  { value: 'revision_required', label: 'Perlu revisi' },
  { value: 'approved', label: 'Disetujui' },
  { value: 'rejected', label: 'Ditolak' },
];
const PUBLICATION_OPTIONS: Array<{ value: 'all' | PublicationStatus; label: string }> = [
  { value: 'all', label: 'Semua publikasi' },
  { value: 'draft', label: 'Draft' },
  { value: 'published', label: 'Dipublikasikan' },
  { value: 'closed', label: 'Ditutup' },
  { value: 'archived', label: 'Diarsipkan' },
];
const CATEGORIES: ProgramCategory[] = ['Pendidikan', 'Lingkungan', 'Kesehatan', 'Pemberdayaan Masyarakat', 'Teknologi & Digital'];
const FORMATS: Array<{ value: ProgramFormat; label: string }> = [{ value: 'offline', label: 'Offline' }, { value: 'online', label: 'Online' }, { value: 'hybrid', label: 'Hybrid' }];
const PAGE_SIZE = 10;

const proposalTone = (status: ProposalStatus) => status === 'approved' ? 'success' : status === 'rejected' ? 'danger' : status === 'revision_required' ? 'warning' : status === 'submitted' || status === 'under_review' ? 'blue' : 'neutral';
const publicationTone = (status: PublicationStatus) => status === 'published' ? 'success' : status === 'closed' ? 'warning' : status === 'archived' ? 'neutral' : 'blue';
const proposalLabel = (status: ProposalStatus) => PROPOSAL_OPTIONS.find(o => o.value === status)?.label || status;
const publicationLabel = (status: PublicationStatus) => PUBLICATION_OPTIONS.find(o => o.value === status)?.label || status;

const canManageCompletion = (program: Program) => program.proposalStatus === 'approved' && ['published', 'closed'].includes(program.publishedStatus);

type ActionKind = 'approve' | 'revision' | 'reject' | 'publish' | 'unpublish' | 'close';

function toForm(p?: Program | null) {
  return {
    title: p?.title || '', category: (p?.category || 'Pendidikan') as ProgramCategory, summary: p?.summary || '', description: p?.description || '',
    objectives: (p?.objectives || []).join('\n'), format: (p?.format || 'offline') as ProgramFormat, province: p?.province || '', city: p?.city || '',
    address: p?.address || '', startDate: p?.startDate || '', endDate: p?.endDate || '', schedule: p?.schedule || '', targetQuota: String(p?.targetQuota ?? 0),
    requirements: (p?.requirements || []).join('\n'), accessibilityInfo: p?.accessibilityInfo || '', deadline: p?.deadline || '', picName: p?.picName || '',
    picContact: p?.picContact || '', image: p?.image || '',
  };
}

export const ProgramProposalReviewList: React.FC = () => {
  const { programs, adminWorkspaceLoading, adminWorkspaceReady, adminWorkspaceError, refreshAdminWorkspace } = useApp();
  const [proposalFilter, setProposalFilter] = useState<'all' | ProposalStatus>('all');
  const [publicationFilter, setPublicationFilter] = useState<'all' | PublicationStatus>('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [completionId, setCompletionId] = useState<string | null>(null);
  const [action, setAction] = useState<{ kind: ActionKind; program: Program } | null>(null);
  const [notes, setNotes] = useState('');
  const [form, setForm] = useState(toForm());
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'danger'; text: string } | null>(null);

  useEffect(() => { void refreshAdminWorkspace(); }, [refreshAdminWorkspace]);
  useEffect(() => { setPage(1); }, [proposalFilter, publicationFilter, search]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return programs.filter((p) => {
      if (proposalFilter !== 'all' && p.proposalStatus !== proposalFilter) return false;
      if (publicationFilter !== 'all' && p.publishedStatus !== publicationFilter) return false;
      if (!q) return true;
      return [p.title, p.partnerName, p.city, p.category, p.summary].some((v) => String(v || '').toLowerCase().includes(q));
    }).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  }, [programs, proposalFilter, publicationFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pageItems = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const selected = programs.find((p) => p.id === selectedId) || null;
  const editing = programs.find((p) => p.id === editId) || null;
  const completing = programs.find((p) => p.id === completionId) || null;

  const patchProgram = async (programId: string, payload: Record<string, unknown>) => {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/programs/${encodeURIComponent(programId)}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
      });
      const result = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(result.error || 'Gagal menyimpan perubahan program.');
      await refreshAdminWorkspace();
      setFeedback({ tone: 'success', text: 'Perubahan program berhasil disimpan.' });
      return true;
    } catch (error) {
      setFeedback({ tone: 'danger', text: error instanceof Error ? error.message : 'Gagal menyimpan perubahan program.' });
      return false;
    } finally { setBusy(false); }
  };

  const openEdit = (p: Program) => { setForm(toForm(p)); setEditId(p.id); };
  const submitEdit = async () => {
    if (!editing) return;
    const payload = {
      ...form, targetQuota: Number(form.targetQuota),
      objectives: form.objectives.split('\n').map(s => s.trim()).filter(Boolean),
      requirements: form.requirements.split('\n').map(s => s.trim()).filter(Boolean),
    };
    const ok = await patchProgram(editing.id, payload);
    if (ok) setEditId(null);
  };

  const submitAction = async () => {
    if (!action) return;
    const needsNote = ['revision', 'reject'].includes(action.kind);
    if (needsNote && !notes.trim()) { setFeedback({ tone: 'danger', text: 'Catatan/alasan wajib diisi.' }); return; }
    const payload: Record<string, unknown> = {};
    if (action.kind === 'approve') payload.proposalStatus = 'approved';
    if (action.kind === 'revision') { payload.proposalStatus = 'revision_required'; payload.notes = notes.trim(); }
    if (action.kind === 'reject') { payload.proposalStatus = 'rejected'; payload.notes = notes.trim(); }
    if (action.kind === 'publish') payload.publicationStatus = 'published';
    if (action.kind === 'unpublish') payload.publicationStatus = 'draft';
    if (action.kind === 'close') payload.publicationStatus = 'closed';
    const ok = await patchProgram(action.program.id, payload);
    if (ok) { setAction(null); setNotes(''); }
  };

  const uploadImage = async (file: File) => {
    setBusy(true); setFeedback(null);
    try {
      const fd = new FormData(); fd.append('file', file);
      const res = await fetch('/api/admin/program-media', { method: 'POST', body: fd });
      const result = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(result.error || 'Gagal mengunggah gambar.');
      setForm((f) => ({ ...f, image: result.imageUrl }));
    } catch (error) {
      setFeedback({ tone: 'danger', text: error instanceof Error ? error.message : 'Gagal mengunggah gambar.' });
    } finally { setBusy(false); }
  };

  const stats = {
    pending: programs.filter(p => ['submitted', 'under_review'].includes(p.proposalStatus)).length,
    approved: programs.filter(p => p.proposalStatus === 'approved').length,
    published: programs.filter(p => p.publishedStatus === 'published').length,
    total: programs.length,
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--public-navy)]">Pengelolaan Program</h1>
          <p className="mt-1 text-sm text-[var(--public-muted)]">Review proposal, kelola publikasi, dan perbarui detail program.</p>
        </div>
        <Button variant="secondary" onClick={() => void refreshAdminWorkspace()} loading={adminWorkspaceLoading}>Muat ulang</Button>
      </div>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {[['Menunggu review', stats.pending], ['Proposal disetujui', stats.approved], ['Dipublikasikan', stats.published], ['Total program', stats.total]].map(([label, value]) => (
          <Card key={String(label)} className="p-4"><p className="text-xs text-[var(--public-muted)]">{label}</p><p className="mt-1 text-2xl font-bold text-[var(--public-navy)]">{value}</p></Card>
        ))}
      </div>

      {feedback ? <div className={`rounded-xl border px-4 py-3 text-sm ${feedback.tone === 'success' ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-rose-200 bg-rose-50 text-rose-700'}`}>{feedback.text}</div> : null}
      {adminWorkspaceError ? <ErrorState description={adminWorkspaceError} onRetry={() => void refreshAdminWorkspace()} /> : null}

      <Card className="p-4 sm:p-5 space-y-4">
        <div className="grid gap-3 md:grid-cols-[1fr_220px_220px]">
          <TextField label="Cari program" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Judul, mitra, kota, kategori" iconLeft={<Search size={16} />} />
          <label className="block"><span className="block text-sm font-semibold text-[var(--public-navy,#0b2238)]">Status proposal</span>
            <select value={proposalFilter} onChange={(e) => setProposalFilter(e.target.value as any)} className="public-input mt-2 w-full">{PROPOSAL_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select></label>
          <label className="block"><span className="block text-sm font-semibold text-[var(--public-navy,#0b2238)]">Status publikasi</span>
            <select value={publicationFilter} onChange={(e) => setPublicationFilter(e.target.value as any)} className="public-input mt-2 w-full">{PUBLICATION_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select></label>
        </div>

        {adminWorkspaceLoading && !adminWorkspaceReady ? (
          <div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 w-full" />)}</div>
        ) : filtered.length === 0 ? (
          <EmptyState icon={<SlidersHorizontal size={22} />} title="Tidak ada program" description="Coba ubah filter atau kata pencarian." action={<Button variant="secondary" onClick={() => { setSearch(''); setProposalFilter('all'); setPublicationFilter('all'); }}>Reset filter</Button>} />
        ) : (
          <div className="space-y-3">
            {pageItems.map((p) => (
              <div key={p.id} className="rounded-xl border border-[var(--public-line)] bg-white p-4">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-bold text-[var(--public-navy)]">{p.title}</h3>
                      <Badge tone={proposalTone(p.proposalStatus)}>{proposalLabel(p.proposalStatus)}</Badge>
                      <Badge tone={publicationTone(p.publishedStatus)}>{publicationLabel(p.publishedStatus)}</Badge>
                      {canManageCompletion(p) ? <Badge tone={p.executionStatus === 'pending_completion' ? 'warning' : 'neutral'}>{EXECUTION_STATUS_LABELS[p.executionStatus || 'planned']}</Badge> : null}
                    </div>
                    <p className="text-xs text-[var(--public-muted)]">{p.partnerName} · {p.category} · {p.city || p.province || 'Lokasi belum dicantumkan'}</p>
                    <p className="text-xs text-[var(--public-muted)]">Batas pendaftaran {p.deadline} · Kuota {p.targetQuota} · Terdaftar {p.enrolledCount}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button variant="secondary" size="sm" iconLeft={<Eye size={14} />} onClick={() => setSelectedId(p.id)}>Detail</Button>
                    <Button variant="secondary" size="sm" iconLeft={<Pencil size={14} />} onClick={() => openEdit(p)}>Edit</Button>
                    {canManageCompletion(p) ? <Button variant="secondary" size="sm" iconLeft={<ClipboardCheck size={14} />} onClick={() => setCompletionId(p.id)}>Laporan &amp; penyelesaian</Button> : null}
                    {['submitted', 'under_review', 'revision_required'].includes(p.proposalStatus) ? <>
                      <Button size="sm" onClick={() => { setNotes(''); setAction({ kind: 'approve', program: p }); }}>Setujui</Button>
                      <Button variant="secondary" size="sm" onClick={() => { setNotes(''); setAction({ kind: 'revision', program: p }); }}>Minta revisi</Button>
                      <Button variant="danger" size="sm" onClick={() => { setNotes(''); setAction({ kind: 'reject', program: p }); }}>Tolak</Button>
                    </> : null}
                    {p.proposalStatus === 'approved' && p.publishedStatus !== 'published' ? <Button size="sm" onClick={() => setAction({ kind: 'publish', program: p })}>Publikasikan</Button> : null}
                    {p.publishedStatus === 'published' ? <>
                      <Button variant="secondary" size="sm" onClick={() => setAction({ kind: 'unpublish', program: p })}>Unpublish</Button>
                      <Button variant="danger" size="sm" onClick={() => setAction({ kind: 'close', program: p })}>Tutup</Button>
                    </> : null}
                  </div>
                </div>
              </div>
            ))}
            <div className="flex items-center justify-between pt-2 text-sm text-[var(--public-muted)]">
              <span>Halaman {page} dari {totalPages}</span>
              <div className="flex gap-2">
                <Button variant="secondary" size="sm" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page <= 1}>Sebelumnya</Button>
                <Button variant="secondary" size="sm" onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page >= totalPages}>Berikutnya</Button>
              </div>
            </div>
          </div>
        )}
      </Card>

      <ProgramCompletionModal program={completing} onClose={() => setCompletionId(null)} onChanged={refreshAdminWorkspace} />

      <Modal isOpen={!!selected} onClose={() => setSelectedId(null)} title={selected?.title || 'Detail program'}>
        {selected ? <div className="space-y-4 text-sm">
          <div className="flex flex-wrap gap-2"><Badge tone={proposalTone(selected.proposalStatus)}>{proposalLabel(selected.proposalStatus)}</Badge><Badge tone={publicationTone(selected.publishedStatus)}>{publicationLabel(selected.publishedStatus)}</Badge></div>
          <dl className="grid gap-3 sm:grid-cols-2">
            {[['Mitra', selected.partnerName], ['Kategori', selected.category], ['Format', selected.format], ['Lokasi', [selected.city, selected.province].filter(Boolean).join(', ') || '-'], ['Jadwal', selected.schedule], ['Periode', `${selected.startDate} - ${selected.endDate}`], ['Batas pendaftaran', selected.deadline], ['Kuota', `${selected.enrolledCount}/${selected.targetQuota}`], ['PIC', `${selected.picName} (${selected.picContact})`]].map(([k, v]) => (
              <div key={String(k)}><dt className="text-[var(--public-muted)]">{k}</dt><dd className="font-medium text-[var(--public-navy)]">{String(v || '-')}</dd></div>
            ))}
          </dl>
          <div><p className="text-[var(--public-muted)]">Ringkasan</p><p className="mt-1 text-[var(--public-navy)]">{selected.summary}</p></div>
          <div><p className="text-[var(--public-muted)]">Deskripsi</p><p className="mt-1 whitespace-pre-wrap text-[var(--public-navy)]">{selected.description}</p></div>
          {selected.reviewNotes ? <div><p className="text-[var(--public-muted)]">Catatan review</p><p className="mt-1 whitespace-pre-wrap text-[var(--public-navy)]">{selected.reviewNotes}</p></div> : null}
        </div> : null}
      </Modal>

      <Modal isOpen={!!editing} onClose={() => !busy && setEditId(null)} title="Edit detail program">
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Judul" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            <label className="block"><span className="block text-sm font-semibold text-[var(--public-navy,#0b2238)]">Kategori</span><select className="public-input mt-2 w-full" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as ProgramCategory })}>{CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}</select></label>
          </div>
          <TextField label="Ringkasan" value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} />
          <label className="block"><span className="block text-sm font-semibold text-[var(--public-navy,#0b2238)]">Deskripsi</span><textarea className="public-input mt-2 w-full min-h-[120px]" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label>
          <div className="grid gap-4 sm:grid-cols-3">
            <label className="block"><span className="block text-sm font-semibold text-[var(--public-navy,#0b2238)]">Format</span><select className="public-input mt-2 w-full" value={form.format} onChange={(e) => setForm({ ...form, format: e.target.value as ProgramFormat })}>{FORMATS.map(f => <option key={f.value} value={f.value}>{f.label}</option>)}</select></label>
            <TextField label="Provinsi" value={form.province} onChange={(e) => setForm({ ...form, province: e.target.value })} />
            <TextField label="Kota" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
          </div>
          <TextField label="Alamat" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          <div className="grid gap-4 sm:grid-cols-3">
            <TextField label="Tanggal mulai" type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
            <TextField label="Tanggal selesai" type="date" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} />
            <TextField label="Batas pendaftaran" type="date" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Jadwal" value={form.schedule} onChange={(e) => setForm({ ...form, schedule: e.target.value })} />
            <TextField label="Kuota target" type="number" min={0} value={form.targetQuota} onChange={(e) => setForm({ ...form, targetQuota: e.target.value })} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Nama PIC" value={form.picName} onChange={(e) => setForm({ ...form, picName: e.target.value })} />
            <TextField label="Kontak PIC" value={form.picContact} onChange={(e) => setForm({ ...form, picContact: e.target.value })} />
          </div>
          <label className="block"><span className="block text-sm font-semibold text-[var(--public-navy,#0b2238)]">Tujuan (satu per baris)</span><textarea className="public-input mt-2 w-full min-h-[80px]" value={form.objectives} onChange={(e) => setForm({ ...form, objectives: e.target.value })} /></label>
          <label className="block"><span className="block text-sm font-semibold text-[var(--public-navy,#0b2238)]">Persyaratan (satu per baris)</span><textarea className="public-input mt-2 w-full min-h-[80px]" value={form.requirements} onChange={(e) => setForm({ ...form, requirements: e.target.value })} /></label>
          <TextField label="Informasi aksesibilitas" value={form.accessibilityInfo} onChange={(e) => setForm({ ...form, accessibilityInfo: e.target.value })} />
          <div className="space-y-2">
            <TextField label="URL gambar" value={form.image} onChange={(e) => setForm({ ...form, image: e.target.value })} />
            <label className="block text-sm text-[var(--public-muted)]">Unggah gambar baru<input type="file" accept="image/jpeg,image/png,image/webp" className="mt-1 block w-full text-sm" onChange={(e) => { const f = e.target.files?.[0]; if (f) void uploadImage(f); }} /></label>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setEditId(null)} disabled={busy}>Batal</Button>
            <Button onClick={() => void submitEdit()} loading={busy}>Simpan perubahan</Button>
          </div>
        </div>
      </Modal>

      <Modal isOpen={!!action} onClose={() => !busy && setAction(null)} title="Konfirmasi tindakan">
        {action ? <div className="space-y-4">
          <p className="text-sm text-[var(--public-muted)]">Anda akan <span className="font-semibold text-[var(--public-navy)]">{
            action.kind === 'approve' ? 'menyetujui proposal' : action.kind === 'revision' ? 'meminta revisi proposal' : action.kind === 'reject' ? 'menolak proposal' : action.kind === 'publish' ? 'mempublikasikan program' : action.kind === 'unpublish' ? 'mengembalikan program ke draft' : 'menutup program'
          }</span> untuk <span className="font-semibold text-[var(--public-navy)]">{action.program.title}</span>.</p>
          {['revision', 'reject'].includes(action.kind) ? <label className="block"><span className="block text-sm font-semibold text-[var(--public-navy,#0b2238)]">{action.kind === 'revision' ? 'Catatan revisi (wajib)' : 'Alasan penolakan (wajib)'}</span><textarea className="public-input mt-2 w-full min-h-[100px]" value={notes} onChange={(e) => setNotes(e.target.value)} /></label> : null}
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setAction(null)} disabled={busy}>Batal</Button>
            <Button variant={['reject', 'close'].includes(action.kind) ? 'danger' : 'primary'} onClick={() => void submitAction()} loading={busy}>Konfirmasi</Button>
          </div>
        </div> : null}
      </Modal>
    </div>
  );
};
