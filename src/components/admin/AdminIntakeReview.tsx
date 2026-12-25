'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, Eye, FileText, KeyRound, RefreshCw, Search, ShieldCheck, XCircle } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Modal } from '../common/Modal';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { EmptyState } from '../ui/EmptyState';
import { ErrorState } from '../ui/ErrorState';
import { Skeleton } from '../ui/Skeleton';
import { PartnerChangeRequests } from './PartnerChangeRequests';

type Application = {
  id: string;
  partner_id?: string | null;
  organization_name: string;
  organization_type: string;
  sector: string;
  description: string;
  website: string | null;
  province: string;
  city: string;
  address: string;
  pic_name: string;
  pic_role: string;
  pic_email: string;
  pic_phone: string;
  status: string;
  review_notes: string | null;
  account_status: string;
  is_offline: boolean;
  created_at: string;
  reviewed_at?: string | null;
};

type Document = { id: string; application_id: string | null; organization_id?: string | null; file_name: string; url: string | null; storage_path?: string | null };
type Volunteer = { id: string; full_name: string; email: string; phone: string; province: string; city: string; motivation: string; status: string; review_notes: string | null; created_at: string };
type ApprovedPartner = { id: string; user_id?: string | null; name: string; pic_name: string; pic_email: string; pic_phone: string; status: string; created_at: string; account_ready?: boolean };
type Section = 'partnerships' | 'volunteers' | 'accounts';
type StatusFilter = 'all' | 'submitted' | 'under_review' | 'revision_required' | 'approved' | 'rejected';

const statusLabels: Record<string, string> = {
  submitted: 'Diajukan',
  under_review: 'Dalam peninjauan',
  revision_required: 'Perlu revisi',
  approved: 'Disetujui',
  rejected: 'Ditolak',
};

const statusTone: Record<string, 'neutral' | 'blue' | 'warning' | 'success' | 'danger'> = {
  submitted: 'neutral',
  under_review: 'blue',
  revision_required: 'warning',
  approved: 'success',
  rejected: 'danger',
};

const PAGE_SIZE = 10;
const numberFormatter = new Intl.NumberFormat('id-ID');
const fieldClass = 'w-full rounded-lg border border-slate-300 bg-white p-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100';

const emptyForm = {
  organization_name: '', organization_type: 'foundation', sector: '', province: '', city: '', address: '', description: '', website: '', pic_name: '', pic_role: '', pic_email: '', pic_phone: '',
};

function formatDate(value?: string | null) {
  if (!value) return '-';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function AdminIntakeReview() {
  const { refreshAdminWorkspace } = useApp();
  const [apps, setApps] = useState<Application[]>([]);
  const [docs, setDocs] = useState<Document[]>([]);
  const [volunteers, setVolunteers] = useState<Volunteer[]>([]);
  const [approvedPartners, setApprovedPartners] = useState<ApprovedPartner[]>([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [passwordNotice, setPasswordNotice] = useState('');
  const [loading, setLoading] = useState(true);
  const [section, setSection] = useState<Section>('partnerships');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [manual, setManual] = useState(false);
  const [manualDocument, setManualDocument] = useState<File | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [selected, setSelected] = useState<Application | null>(null);
  const [decisionModal, setDecisionModal] = useState<{ app: Application; status: 'approved' | 'revision_required' | 'rejected' | 'under_review' } | null>(null);
  const [decisionNote, setDecisionNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [docBusyId, setDocBusyId] = useState<string | null>(null);
  const [linkBusyId, setLinkBusyId] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [appRes, volRes] = await Promise.all([
        fetch('/api/admin/partnership-applications', { credentials: 'include' }),
        fetch('/api/admin/volunteer-registrations', { credentials: 'include' }),
      ]);
      const appData = await appRes.json();
      const volData = await volRes.json();
      if (!appRes.ok) throw new Error(appData.error || 'Gagal memuat pengajuan mitra.');
      if (!volRes.ok) throw new Error(volData.error || 'Gagal memuat pendaftaran relawan.');
      setApps(appData.applications || []);
      setDocs(appData.documents || []);
      setApprovedPartners(appData.approvedPartners || []);
      setVolunteers(volData.registrations || []);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal memuat data pengelolaan.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);
  useEffect(() => { setPage(1); }, [statusFilter, searchQuery]);

  const filteredApplications = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return apps.filter(app => {
      if (statusFilter !== 'all' && app.status !== statusFilter) return false;
      if (!q) return true;
      return [app.organization_name, app.pic_name, app.pic_email, app.sector, app.city, app.province, app.organization_type].some(v => (v || '').toLowerCase().includes(q));
    });
  }, [apps, statusFilter, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredApplications.length / PAGE_SIZE));
  const pagedApplications = filteredApplications.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  useEffect(() => { if (page > totalPages) setPage(totalPages); }, [page, totalPages]);

  const statusCounts = useMemo(() => {
    const counts: Record<StatusFilter, number> = { all: apps.length, submitted: 0, under_review: 0, revision_required: 0, approved: 0, rejected: 0 };
    for (const app of apps) if (app.status in counts) counts[app.status as StatusFilter] += 1;
    return counts;
  }, [apps]);

  const docsFor = useCallback((app: Application) => docs.filter(d => d.application_id === app.id || (app.partner_id && d.organization_id === app.partner_id)), [docs]);

  const approvedPartnerFor = useCallback((app: Application) => {
    if (app.partner_id) {
      const byId = approvedPartners.find(partner => partner.id === app.partner_id);
      if (byId) return byId;
    }
    const email = (app.pic_email || '').trim().toLowerCase();
    const name = (app.organization_name || '').trim().toLowerCase();
    return approvedPartners.find(partner => (partner.pic_email || '').trim().toLowerCase() === email)
      || approvedPartners.find(partner => (partner.name || '').trim().toLowerCase() === name)
      || null;
  }, [approvedPartners]);

  const openSignedDoc = async (app: Application, doc: Document) => {
    setDocBusyId(doc.id);
    setError('');
    try {
      const res = await fetch(`/api/admin/partnership-applications/${encodeURIComponent(app.id)}/documents/${encodeURIComponent(doc.id)}`, { credentials: 'include' });
      const data = await res.json();
      if (!res.ok || !data.url) throw new Error(data.error || 'Gagal membuka dokumen.');
      window.open(data.url, '_blank', 'noopener,noreferrer');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal membuka dokumen.');
    } finally {
      setDocBusyId(null);
    }
  };

  const submitDecision = async () => {
    if (!decisionModal) return;
    const { app, status } = decisionModal;
    const note = decisionNote.trim();
    if ((status === 'revision_required' || status === 'rejected') && !note) {
      setError(status === 'revision_required' ? 'Catatan revisi wajib diisi.' : 'Alasan penolakan wajib diisi.');
      return;
    }
    setBusy(true);
    setError('');
    setNotice('');
    setPasswordNotice('');
    try {
      const res = await fetch(`/api/admin/partnership-applications/${encodeURIComponent(app.id)}`, {
        method: 'PATCH', credentials: 'include', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, notes: note }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Keputusan gagal disimpan.');
      if (status === 'approved') {
        const delivery = data.emailDelivery === 'sent' ? 'Pemberitahuan email terkirim.' : data.emailDelivery === 'prepared' ? 'Pemberitahuan email belum dikonfigurasi; tautan akses Supabase tetap diproses.' : data.emailDelivery === 'failed' ? 'Pemberitahuan email gagal dikirim; tautan akses Supabase tetap diproses.' : 'Akun sudah ada.';
        setPasswordNotice(data.accountAlreadyCreated ? delivery : `Supabase mengirim tautan akses one-time ke email PIC. Setelah tautan dibuka, PIC membuat kata sandi sendiri lalu masuk lewat tombol Masuk. ${delivery}`);
      } else {
        setNotice(status === 'under_review' ? 'Pengajuan ditandai sedang ditinjau.' : status === 'revision_required' ? (data.emailDelivery === 'sent'
          ? 'Permintaan revisi disimpan dan dikirim ke email PIC.'
          : 'Permintaan revisi disimpan, tetapi email belum terkirim. Hubungi PIC secara manual dan minta ia mengisi ulang formulir pengajuan dengan email yang sama.') : 'Pengajuan ditolak.');
      }
      setDecisionModal(null);
      setDecisionNote('');
      setSelected(null);
      await Promise.all([load(), refreshAdminWorkspace()]);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Keputusan gagal disimpan.');
    } finally {
      setBusy(false);
    }
  };

  const saveManual = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setNotice('');
    const data = new FormData();
    Object.entries(form).forEach(([k, v]) => data.set(k, v));
    if (manualDocument) data.set('document', manualDocument);
    try {
      const res = await fetch('/api/admin/partnership-applications', { method: 'POST', credentials: 'include', body: data });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || 'Gagal menyimpan pengajuan.');
      setManual(false);
      setManualDocument(null);
      setForm(emptyForm);
      setNotice('Pengajuan offline dicatat dan siap direview.');
      await Promise.all([load(), refreshAdminWorkspace()]);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal menyimpan pengajuan.');
    }
  };

  const decideVolunteer = async (id: string, status: string) => {
    setError(''); setNotice('');
    try {
      const res = await fetch('/api/admin/volunteer-registrations', { method: 'PATCH', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, status, notes: notes[`v-${id}`] || '' }) });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || 'Gagal menyimpan seleksi.');
      setNotice('Hasil seleksi relawan tersimpan.');
      await Promise.all([load(), refreshAdminWorkspace()]);
    } catch (e) { setError(e instanceof Error ? e.message : 'Gagal menyimpan seleksi.'); }
  };

  const sendPartnerSetupLink = async (partner: ApprovedPartner, busyId: string) => {
    setLinkBusyId(busyId);
    setError(''); setNotice(''); setPasswordNotice('');
    try {
      const res = await fetch(`/api/admin/partners/${encodeURIComponent(partner.id)}/account`, { method: 'POST', credentials: 'include' });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || 'Tautan setup password gagal dikirim.');
      setPasswordNotice(`${result.message || 'Tautan setup password diproses.'} Minta PIC ${partner.name} membuka tautan di email, membuat kata sandi, lalu masuk lewat tombol Masuk.`);
      await Promise.all([load(), refreshAdminWorkspace()]);
    } catch (e) { setError(e instanceof Error ? e.message : 'Tautan setup password gagal dikirim.'); }
    finally { setLinkBusyId(''); }
  };

  const sendApplicationSetupLink = (app: Application) => {
    const partner = approvedPartnerFor(app);
    if (!partner) {
      setError(`Organisasi ${app.organization_name} belum tersedia sebagai mitra disetujui, jadi tautan setup password belum bisa dikirim.`);
      return;
    }
    void sendPartnerSetupLink(partner, `app:${app.id}`);
  };

  return (
    <div className="mx-auto max-w-7xl space-y-5 px-4 pb-8 pt-0 sm:px-6 lg:px-8">
      {(error || notice || passwordNotice) && (
        <div role={error ? 'alert' : 'status'} className={`rounded-xl border p-3 text-sm ${error ? 'border-rose-200 bg-rose-50 text-rose-800' : 'border-emerald-200 bg-emerald-50 text-emerald-800'}`}>
          {error || passwordNotice || notice}
        </div>
      )}

      <PartnerChangeRequests onDecided={load} />

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Jenis pengelolaan admin">
        {[
          { id: 'partnerships' as const, label: 'Pengajuan Mitra' },
          { id: 'volunteers' as const, label: 'Seleksi Relawan' },
          { id: 'accounts' as const, label: 'Akun Mitra Disetujui' },
        ].map(item => (
          <button key={item.id} type="button" role="tab" aria-selected={section === item.id} onClick={() => setSection(item.id)}
            className={`rounded-xl px-4 py-2.5 text-xs font-bold transition-colors ${section === item.id ? 'bg-[#0B2238] text-white' : 'border border-slate-200 bg-white text-slate-600 hover:text-slate-900'}`}>
            {item.label}
          </button>
        ))}
      </div>

      {section === 'partnerships' && (
        <>
          <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="relative min-w-[220px] flex-1">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                <input type="search" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} placeholder="Cari organisasi, PIC, sektor, atau lokasi..."
                  aria-label="Cari pengajuan mitra" className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-9 pr-3 text-sm focus:ring-2 focus:ring-blue-500" />
              </div>
              <div className="flex gap-2">
                <Button variant="secondary" size="sm" onClick={() => void load()}><RefreshCw size={14} />Muat ulang</Button>
                <button type="button" onClick={() => setManual(v => !v)} className="navy-button">{manual ? 'Tutup formulir' : 'Tambah mitra offline'}</button>
              </div>
            </div>

            <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter status pengajuan">
              {(['all', 'submitted', 'under_review', 'revision_required', 'approved', 'rejected'] as StatusFilter[]).map(s => (
                <button key={s} type="button" role="tab" aria-selected={statusFilter === s} onClick={() => setStatusFilter(s)}
                  className={`rounded-full px-3 py-2 text-xs font-semibold border transition-colors ${statusFilter === s ? 'bg-[#0B2238] text-white border-[#0B2238]' : 'bg-white text-slate-600 border-slate-200 hover:text-slate-900'}`}>
                  {s === 'all' ? 'Semua' : statusLabels[s]} <span className="tabular-nums">({statusCounts[s]})</span>
                </button>
              ))}
            </div>

            {manual && (
              <form onSubmit={saveManual} className="grid gap-3 border-t border-slate-100 pt-4 md:grid-cols-2">
                <label className="text-xs font-semibold">Jenis organisasi
                  <select className={`${fieldClass} mt-1`} value={form.organization_type} onChange={e => setForm(c => ({ ...c, organization_type: e.target.value }))}>
                    {[['corporate', 'Perusahaan'], ['foundation', 'Yayasan'], ['community', 'Komunitas'], ['university', 'Perguruan tinggi'], ['school', 'Sekolah']].map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                  </select>
                </label>
                {([
                  ['organization_name', 'Nama organisasi', true], ['sector', 'Sektor', true], ['province', 'Provinsi', true], ['city', 'Kota/Kabupaten', true],
                  ['address', 'Alamat', false], ['description', 'Profil singkat', false], ['website', 'Website', false, 'url'],
                  ['pic_name', 'Nama PIC', true], ['pic_role', 'Jabatan PIC', true], ['pic_email', 'Email PIC', true, 'email'], ['pic_phone', 'WhatsApp PIC', true],
                ] as [keyof typeof emptyForm, string, boolean, string?][]).map(([key, label, required, type]) => (
                  <label key={key} className="text-xs font-semibold">{label}
                    <input required={required} type={type || 'text'} className={`${fieldClass} mt-1`} value={form[key]} onChange={e => setForm(c => ({ ...c, [key]: e.target.value }))} />
                  </label>
                ))}
                <label className="text-xs font-semibold">Dokumen pendukung
                  <input type="file" accept="application/pdf,image/jpeg,image/png" onChange={e => setManualDocument(e.target.files?.[0] || null)} className="mt-1 block w-full text-xs" />
                </label>
                <button type="submit" className="navy-button md:col-span-2">Simpan pengajuan offline</button>
              </form>
            )}
          </section>

          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
            {loading ? (
              <div className="space-y-3 p-5" aria-label="Memuat pengajuan">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-20 w-full rounded-xl" />)}</div>
            ) : error && apps.length === 0 ? (
              <div className="p-5"><ErrorState title="Gagal memuat pengajuan" description={error} onRetry={() => void load()} /></div>
            ) : filteredApplications.length === 0 ? (
              <div className="p-5"><EmptyState icon={<FileText size={22} />} title="Tidak ada pengajuan" description="Tidak ada pengajuan mitra yang cocok dengan filter atau pencarian saat ini." action={<Button variant="secondary" size="sm" onClick={() => { setSearchQuery(''); setStatusFilter('all'); }}>Reset filter</Button>} /></div>
            ) : (
              <>
                <div className="divide-y divide-slate-100">
                  {pagedApplications.map(app => (
                    <article key={app.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="break-words text-sm font-bold text-slate-900">{app.organization_name}</h3>
                          <Badge tone={statusTone[app.status] || 'neutral'}>{statusLabels[app.status] || app.status}</Badge>
                          {app.is_offline && <Badge tone="blue">Offline</Badge>}
                        </div>
                        <p className="text-xs text-slate-500">{app.sector} · {app.city}, {app.province}</p>
                        <p className="text-xs text-slate-500">PIC: {app.pic_name} · {formatDate(app.created_at)}</p>
                      </div>
                      <div className="flex shrink-0 flex-wrap gap-2">
                        {app.status === 'approved' && !approvedPartnerFor(app)?.account_ready && (
                          <Button
                            variant="soft"
                            size="sm"
                            iconLeft={<KeyRound size={14} />}
                            loading={linkBusyId === `app:${app.id}`}
                            disabled={!approvedPartnerFor(app)}
                            title={approvedPartnerFor(app) ? 'Kirim ulang tautan one-time agar PIC membuat kata sandi untuk login' : 'Organisasi mitra disetujui belum tersedia'}
                            onClick={() => sendApplicationSetupLink(app)}
                          >
                            Kirim ulang setup password
                          </Button>
                        )}
                        <Button variant="secondary" size="sm" onClick={() => { setSelected(app); setDecisionNote(app.review_notes || ''); }}><Eye size={14} />Detail</Button>
                      </div>
                    </article>
                  ))}
                </div>
                <div className="flex items-center justify-between border-t border-slate-100 px-5 py-4 text-sm text-slate-600">
                  <span>Menampilkan {(page - 1) * PAGE_SIZE + 1}-{Math.min(page * PAGE_SIZE, filteredApplications.length)} dari {numberFormatter.format(filteredApplications.length)}</span>
                  <div className="flex gap-2">
                    <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPage(p => Math.max(1, p - 1))}>Sebelumnya</Button>
                    <Button variant="secondary" size="sm" disabled={page >= totalPages} onClick={() => setPage(p => Math.min(totalPages, p + 1))}>Berikutnya</Button>
                  </div>
                </div>
              </>
            )}
          </section>
        </>
      )}

      {section === 'volunteers' && (
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="border-b border-slate-100 p-4 sm:p-5">
            <h2 className="text-base font-bold text-slate-900">Seleksi Relawan</h2>
            <p className="mt-1 text-xs text-slate-500">Relawan tidak mendapat akun portal saat ini; admin dapat mengirim follow-up melalui menu follow-up.</p>
          </div>
          {loading ? <p role="status" className="p-5 text-center text-xs text-slate-500">Memuat pendaftaran relawan...</p>
            : volunteers.length === 0 ? <p className="p-5 text-center text-xs text-slate-500">Belum ada pendaftar relawan.</p>
            : <div className="divide-y divide-slate-100">{volunteers.map(volunteer => (
              <article key={volunteer.id} className="space-y-3 p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">{volunteer.full_name}</h3>
                    <p className="mt-1 text-xs text-slate-500">{volunteer.email} · {volunteer.phone} · {volunteer.city}, {volunteer.province}</p>
                  </div>
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold text-slate-700">{volunteer.status.replaceAll('_', ' ')}</span>
                </div>
                <p className="whitespace-pre-wrap text-xs leading-relaxed text-slate-600">{volunteer.motivation}</p>
                <textarea className={fieldClass} placeholder="Catatan seleksi" value={notes[`v-${volunteer.id}`] ?? volunteer.review_notes ?? ''} onChange={e => setNotes(c => ({ ...c, [`v-${volunteer.id}`]: e.target.value }))} />
                <div className="flex flex-wrap gap-2">
                  {[['under_review', 'Tinjau'], ['revision_required', 'Minta informasi'], ['selected', 'Pilih'], ['rejected', 'Tolak']].map(([status, label]) => (
                    <button key={status} type="button" onClick={() => void decideVolunteer(volunteer.id, status)} className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50">{label}</button>
                  ))}
                </div>
              </article>
            ))}</div>}
        </section>
      )}

      {section === 'accounts' && (
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="border-b border-slate-100 p-4 sm:p-5">
            <h2 className="text-base font-bold text-slate-900">Akun Mitra Disetujui</h2>
            <p className="mt-1 text-xs text-slate-500">Kirim ulang tautan one-time agar PIC membuat kata sandi untuk login, termasuk mitra lama yang belum menerima email setup password.</p>
          </div>
          {approvedPartners.length === 0 ? <p className="p-5 text-center text-xs text-slate-500">Belum ada mitra disetujui.</p>
            : <div className="divide-y divide-slate-100">{approvedPartners.map(partner => (
              <article key={partner.id} className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center sm:p-5">
                <div><h3 className="text-sm font-bold text-slate-900">{partner.name}</h3><p className="mt-1 text-xs text-slate-500">{partner.pic_name} · {partner.pic_email} · {partner.pic_phone}</p></div>
                {partner.account_ready
                  ? <Badge tone="success">Akun aktif</Badge>
                  : <Button variant="soft" size="sm" iconLeft={<KeyRound size={14} />} loading={linkBusyId === `org:${partner.id}`} onClick={() => void sendPartnerSetupLink(partner, `org:${partner.id}`)}>Kirim ulang setup password</Button>}
              </article>
            ))}</div>}
        </section>
      )}

      <Modal isOpen={!!selected} onClose={() => setSelected(null)} title={selected?.organization_name || 'Detail Pengajuan'} subtitle="Detail pengajuan kemitraan" maxWidth="4xl">
        {selected && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={statusTone[selected.status] || 'neutral'}>{statusLabels[selected.status] || selected.status}</Badge>
              {selected.is_offline && <Badge tone="blue">Offline</Badge>}
              <span className="text-xs text-slate-500">Diajukan {formatDate(selected.created_at)}</span>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 text-sm">
              <Info label="Jenis organisasi" value={selected.organization_type} />
              <Info label="Sektor" value={selected.sector} />
              <Info label="Lokasi" value={`${selected.city}, ${selected.province}`} />
              <Info label="Website" value={selected.website || '-'} />
              <div className="sm:col-span-2"><Info label="Alamat" value={selected.address || '-'} /></div>
              <div className="sm:col-span-2"><Info label="Profil singkat" value={selected.description || '-'} /></div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <h4 className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-2"><ShieldCheck size={16} className="text-blue-600" />Kontak PIC</h4>
              <div className="grid gap-3 sm:grid-cols-2 text-sm">
                <Info label="Nama" value={selected.pic_name} />
                <Info label="Jabatan" value={selected.pic_role} />
                <Info label="Email" value={selected.pic_email} />
                <Info label="Telepon/WhatsApp" value={selected.pic_phone} />
              </div>
            </div>

            <div>
              <h4 className="text-sm font-bold text-slate-900 mb-3">Dokumen</h4>
              {docsFor(selected).length === 0 ? <p className="text-sm text-slate-500">Tidak ada dokumen terlampir.</p> : (
                <div className="space-y-2">
                  {docsFor(selected).map(doc => (
                    <div key={doc.id} className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 p-3">
                      <div className="min-w-0 flex items-center gap-2 text-sm text-slate-700"><FileText size={16} className="shrink-0 text-slate-400" /><span className="truncate">{doc.file_name}</span></div>
                      <Button variant="secondary" size="sm" disabled={docBusyId === doc.id} onClick={() => void openSignedDoc(selected, doc)}><Download size={14} />{docBusyId === doc.id ? 'Memuat...' : 'Unduh'}</Button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {selected.review_notes && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                <p className="font-semibold mb-1">Catatan keputusan sebelumnya</p>
                <p className="whitespace-pre-wrap">{selected.review_notes}</p>
              </div>
            )}

            <div className="rounded-xl border border-slate-200 p-4 text-sm text-slate-600">
              <p><span className="font-semibold text-slate-800">Status akun:</span> {selected.account_status}</p>
              {selected.reviewed_at && <p className="mt-1"><span className="font-semibold text-slate-800">Terakhir ditinjau:</span> {formatDate(selected.reviewed_at)}</p>}
            </div>

            {selected.status !== 'approved' && selected.status !== 'rejected' && (
              <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                <Button variant="secondary" size="sm" onClick={() => { setDecisionModal({ app: selected, status: 'under_review' }); setDecisionNote(selected.review_notes || ''); }}>Tandai ditinjau</Button>
                <Button variant="secondary" size="sm" onClick={() => { setDecisionModal({ app: selected, status: 'revision_required' }); setDecisionNote(selected.review_notes || ''); }}><RefreshCw size={14} />Minta revisi</Button>
                <Button variant="danger" size="sm" onClick={() => { setDecisionModal({ app: selected, status: 'rejected' }); setDecisionNote(selected.review_notes || ''); }}><XCircle size={14} />Tolak</Button>
                <Button variant="primary" size="sm" className="!bg-emerald-700 hover:!bg-emerald-800 !border-emerald-700" onClick={() => { setDecisionModal({ app: selected, status: 'approved' }); setDecisionNote(selected.review_notes || ''); }}><ShieldCheck size={14} />Setujui & buat akun</Button>
              </div>
            )}
          </div>
        )}
      </Modal>

      <Modal isOpen={!!decisionModal} onClose={() => !busy && setDecisionModal(null)} title={decisionModal ? decisionTitle(decisionModal.status) : 'Konfirmasi'} subtitle={decisionModal?.app.organization_name} maxWidth="lg">
        {decisionModal && (
          <div className="space-y-4">
            <p className="text-sm text-slate-600">{decisionDescription(decisionModal.status)}</p>
            <label className="block text-sm font-semibold text-slate-800">
              {decisionModal.status === 'revision_required' ? 'Catatan revisi (wajib)' : decisionModal.status === 'rejected' ? 'Alasan penolakan (wajib)' : 'Catatan (opsional)'}
              <textarea className={`${fieldClass} mt-1 min-h-[110px]`} value={decisionNote} onChange={e => setDecisionNote(e.target.value)} placeholder={decisionModal.status === 'under_review' ? 'Catatan internal opsional...' : 'Tuliskan catatan yang jelas untuk calon mitra...'} />
            </label>
            <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
              <Button variant="secondary" size="sm" disabled={busy} onClick={() => setDecisionModal(null)}>Batal</Button>
              <Button variant={decisionModal.status === 'rejected' ? 'danger' : 'primary'} size="sm" disabled={busy} className={decisionModal.status === 'approved' ? '!bg-emerald-700 hover:!bg-emerald-800 !border-emerald-700' : ''} onClick={() => void submitDecision()}>
                {busy ? 'Menyimpan...' : 'Konfirmasi'}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return <div><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p><p className="mt-1 text-sm text-slate-800 whitespace-pre-wrap break-words">{value}</p></div>;
}

function decisionTitle(status: string) {
  if (status === 'approved') return 'Setujui pengajuan mitra';
  if (status === 'revision_required') return 'Minta revisi pengajuan';
  if (status === 'rejected') return 'Tolak pengajuan';
  return 'Tandai sedang ditinjau';
}

function decisionDescription(status: string) {
  if (status === 'approved') return 'Aksi ini akan menyetujui pengajuan, menyiapkan akun mitra, dan mengirim tautan akses one-time melalui Supabase. Aksi dicatat di audit log.';
  if (status === 'revision_required') return 'Calon mitra akan diminta memperbaiki pengajuan. Catatan revisi wajib diisi dan dicatat di audit log.';
  if (status === 'rejected') return 'Pengajuan akan ditolak. Alasan penolakan wajib diisi dan dicatat di audit log.';
  return 'Pengajuan akan ditandai sebagai dalam peninjauan.';
}
