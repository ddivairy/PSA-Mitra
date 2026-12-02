'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Eye, Pencil, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Modal } from '../common/Modal';
import { BannerCarousel } from '../public/BannerCarousel';
import { Badge, Button, Card, EmptyState, ErrorState, Skeleton, TextField } from '../ui';

type Banner = {
  id: string; title: string; description: string; imagePath: string; imageUrl: string; altText: string;
  linkUrl: string; programId: string | null; sortOrder: number; isActive: boolean; startsAt: string | null; endsAt: string | null;
};

const emptyForm = () => ({
  title: '', description: '', imagePath: '', imageUrl: '', altText: '', linkUrl: '/', programId: '',
  sortOrder: 0, isActive: true, startsAt: '', endsAt: '',
});

function toLocalInput(value?: string | null) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function fromLocalInput(value: string) {
  if (!value) return '';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? '' : d.toISOString();
}

export const AdminBannerManagement: React.FC = () => {
  const { programs } = useApp();
  const [banners, setBanners] = useState<Banner[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'danger'; text: string } | null>(null);
  const [modal, setModal] = useState<{ mode: 'create' | 'edit'; banner?: Banner } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Banner | null>(null);
  const [preview, setPreview] = useState<Banner | null>(null);
  const [form, setForm] = useState(emptyForm());

  const load = async () => {
    setLoading(true); setError('');
    try {
      const res = await fetch('/api/admin/banners', { cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Gagal memuat banner.');
      setBanners(Array.isArray(data.banners) ? data.banners : []);
    } catch (e) { setError(e instanceof Error ? e.message : 'Gagal memuat banner.'); }
    finally { setLoading(false); }
  };

  useEffect(() => { void load(); }, []);

  const openCreate = () => { setForm(emptyForm()); setModal({ mode: 'create' }); };
  const openEdit = (b: Banner) => {
    setForm({
      title: b.title, description: b.description || '', imagePath: b.imagePath, imageUrl: b.imageUrl, altText: b.altText,
      linkUrl: b.linkUrl, programId: b.programId || '', sortOrder: b.sortOrder || 0, isActive: b.isActive,
      startsAt: toLocalInput(b.startsAt), endsAt: toLocalInput(b.endsAt),
    });
    setModal({ mode: 'edit', banner: b });
  };

  const save = async () => {
    setBusy(true); setFeedback(null);
    try {
      const payload = {
        ...form, programId: form.programId || null, sortOrder: Number(form.sortOrder) || 0,
        startsAt: fromLocalInput(form.startsAt), endsAt: fromLocalInput(form.endsAt),
      };
      const isEdit = modal?.mode === 'edit' && modal.banner;
      const res = await fetch(isEdit ? `/api/admin/banners/${encodeURIComponent(modal.banner!.id)}` : '/api/admin/banners', {
        method: isEdit ? 'PATCH' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan banner.');
      setFeedback({ tone: 'success', text: isEdit ? 'Banner diperbarui.' : 'Banner ditambahkan.' });
      setModal(null);
      await load();
    } catch (e) { setFeedback({ tone: 'danger', text: e instanceof Error ? e.message : 'Gagal menyimpan banner.' }); }
    finally { setBusy(false); }
  };

  const remove = async () => {
    if (!confirmDelete) return;
    setBusy(true); setFeedback(null);
    try {
      const res = await fetch(`/api/admin/banners/${encodeURIComponent(confirmDelete.id)}`, { method: 'DELETE' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Gagal menghapus banner.');
      setFeedback({ tone: 'success', text: 'Banner dihapus.' });
      setConfirmDelete(null);
      await load();
    } catch (e) { setFeedback({ tone: 'danger', text: e instanceof Error ? e.message : 'Gagal menghapus banner.' }); }
    finally { setBusy(false); }
  };

  const toggleActive = async (b: Banner) => {
    setBusy(true); setFeedback(null);
    try {
      const res = await fetch(`/api/admin/banners/${encodeURIComponent(b.id)}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ isActive: !b.isActive }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Gagal memperbarui status banner.');
      await load();
    } catch (e) { setFeedback({ tone: 'danger', text: e instanceof Error ? e.message : 'Gagal memperbarui status banner.' }); }
    finally { setBusy(false); }
  };

  const move = async (id: string, direction: 'up' | 'down') => {
    setBusy(true); setFeedback(null);
    try {
      const res = await fetch('/api/admin/banners/reorder', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, direction }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Gagal mengubah urutan banner.');
      await load();
    } catch (e) { setFeedback({ tone: 'danger', text: e instanceof Error ? e.message : 'Gagal mengubah urutan banner.' }); }
    finally { setBusy(false); }
  };

  const uploadImage = async (file: File) => {
    setBusy(true); setFeedback(null);
    try {
      const fd = new FormData(); fd.append('file', file);
      const res = await fetch('/api/admin/banner-media', { method: 'POST', body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Gagal mengunggah gambar.');
      setForm((f) => ({ ...f, imagePath: data.imagePath, imageUrl: data.imageUrl }));
    } catch (e) { setFeedback({ tone: 'danger', text: e instanceof Error ? e.message : 'Gagal mengunggah gambar.' }); }
    finally { setBusy(false); }
  };

  const previewSlides = useMemo(() => {
    const src = preview || (modal ? { ...form, id: 'preview', imageUrl: form.imageUrl || form.imagePath } as any : null);
    if (!src || !(src.imageUrl || src.imagePath)) return [];
    return [{
      id: src.id || 'preview', image: src.imageUrl || src.imagePath, alt: src.altText || src.title || 'Banner',
      eyebrow: 'Pratinjau', title: src.title || 'Judul banner', description: src.description || 'Deskripsi banner',
      ctaLabel: 'Lihat detail', ctaHref: src.linkUrl || '/program',
    }];
  }, [preview, modal, form]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--public-navy)]">Banner Carousel</h1>
          <p className="mt-1 text-sm text-[var(--public-muted)]">Kelola banner beranda, jadwal tayang, urutan, dan pratinjau.</p>
        </div>
        <div className="flex gap-2"><Button variant="soft" onClick={() => void load()} loading={loading}>Muat ulang</Button><Button variant="success" iconLeft={<Plus size={16} />} onClick={openCreate}>Tambah banner</Button></div>
      </div>

      {feedback ? <div className={`rounded-xl border px-4 py-3 text-sm ${feedback.tone === 'success' ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-rose-200 bg-rose-50 text-rose-700'}`}>{feedback.text}</div> : null}
      {error ? <ErrorState description={error} onRetry={() => void load()} /> : null}

      <Card className="p-4 sm:p-5">
        {loading ? <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-24 w-full" />)}</div>
        : banners.length === 0 ? <EmptyState title="Belum ada banner" description="Tambahkan banner untuk menggantikan fallback beranda." action={<Button variant="success" onClick={openCreate}>Tambah banner</Button>} />
        : <div className="space-y-3">{banners.map((b, idx) => (
          <div key={b.id} className="rounded-xl border border-[var(--public-line)] bg-white p-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-bold text-[var(--public-navy)]">{b.title}</h3>
                  <Badge tone={b.isActive ? 'success' : 'neutral'}>{b.isActive ? 'Aktif' : 'Nonaktif'}</Badge>
                  <Badge tone="blue">Urutan {b.sortOrder}</Badge>
                </div>
                <p className="text-xs text-[var(--public-muted)]">{b.linkUrl}{b.programId ? ` · Program: ${programs.find(p => p.id === b.programId)?.title || b.programId}` : ''}</p>
                <p className="text-xs text-[var(--public-muted)]">Tayang: {b.startsAt ? new Date(b.startsAt).toLocaleString('id-ID') : 'sekarang'} - {b.endsAt ? new Date(b.endsAt).toLocaleString('id-ID') : 'tanpa batas'}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="soft" size="sm" iconLeft={<ArrowUp size={14} />} onClick={() => void move(b.id, 'up')} disabled={busy || idx === 0}>Naik</Button>
                <Button variant="soft" size="sm" iconLeft={<ArrowDown size={14} />} onClick={() => void move(b.id, 'down')} disabled={busy || idx === banners.length - 1}>Turun</Button>
                <Button variant="soft" size="sm" iconLeft={<Eye size={14} />} onClick={() => setPreview(b)}>Pratinjau</Button>
                <Button variant="soft" size="sm" iconLeft={<Pencil size={14} />} onClick={() => openEdit(b)}>Edit</Button>
                <Button variant={b.isActive ? 'soft' : 'success'} size="sm" onClick={() => void toggleActive(b)} disabled={busy}>{b.isActive ? 'Nonaktifkan' : 'Aktifkan'}</Button>
                <Button variant="danger" size="sm" iconLeft={<Trash2 size={14} />} onClick={() => setConfirmDelete(b)}>Hapus</Button>
              </div>
            </div>
          </div>
        ))}</div>}
      </Card>

      <Modal isOpen={!!modal} onClose={() => !busy && setModal(null)} title={modal?.mode === 'edit' ? 'Edit banner' : 'Tambah banner'}>
        <div className="space-y-4">
          <TextField label="Judul" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <label className="block"><span className="block text-sm font-semibold text-[var(--public-navy,#0b2238)]">Deskripsi</span><textarea className="public-input mt-2 w-full min-h-[90px]" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label>
          <TextField label="Alt text (wajib)" value={form.altText} onChange={(e) => setForm({ ...form, altText: e.target.value })} />
          <TextField label="URL tautan (internal /... atau https://...)" value={form.linkUrl} onChange={(e) => setForm({ ...form, linkUrl: e.target.value })} />
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block"><span className="block text-sm font-semibold text-[var(--public-navy,#0b2238)]">Program terkait (opsional)</span>
              <select className="public-input mt-2 w-full" value={form.programId} onChange={(e) => setForm({ ...form, programId: e.target.value })}>
                <option value="">Tidak ada</option>
                {programs.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
              </select></label>
            <TextField label="Urutan" type="number" value={String(form.sortOrder)} onChange={(e) => setForm({ ...form, sortOrder: Number(e.target.value) })} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Mulai tayang" type="datetime-local" value={form.startsAt} onChange={(e) => setForm({ ...form, startsAt: e.target.value })} />
            <TextField label="Selesai tayang" type="datetime-local" value={form.endsAt} onChange={(e) => setForm({ ...form, endsAt: e.target.value })} />
          </div>
          <label className="inline-flex items-center gap-2 text-sm font-medium text-[var(--public-navy)]"><input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} /> Aktif</label>
          <div className="space-y-2">
            <TextField label="Path gambar (terisi setelah unggah)" value={form.imagePath} onChange={(e) => setForm({ ...form, imagePath: e.target.value })} />
            <label className="block text-sm text-[var(--public-muted)]">Unggah gambar (JPG/PNG/WebP, maks 2 MB)<input type="file" accept="image/jpeg,image/png,image/webp" className="mt-1 block w-full text-sm" onChange={(e) => { const f = e.target.files?.[0]; if (f) void uploadImage(f); }} /></label>
          </div>
          {previewSlides.length > 0 ? <div className="border-t border-[var(--public-line)] pt-4"><p className="mb-3 text-sm font-semibold text-[var(--public-navy)]">Pratinjau</p><div className="[&_.public-container]:!max-w-none [&_.public-container]:!px-0 [&_.public-container]:!pt-0"><BannerCarousel slides={previewSlides} /></div></div> : null}
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="soft" onClick={() => setModal(null)} disabled={busy}>Batal</Button>
            <Button variant="success" onClick={() => void save()} loading={busy}>Simpan</Button>
          </div>
        </div>
      </Modal>

      <Modal isOpen={!!preview} onClose={() => setPreview(null)} title="Pratinjau banner">
        {preview ? <div className="[&_.public-container]:!max-w-none [&_.public-container]:!px-0 [&_.public-container]:!pt-0"><BannerCarousel slides={[{ id: preview.id, image: preview.imageUrl, alt: preview.altText, eyebrow: 'Pratinjau', title: preview.title, description: preview.description, ctaLabel: 'Lihat detail', ctaHref: preview.linkUrl }]} /></div> : null}
      </Modal>

      <Modal isOpen={!!confirmDelete} onClose={() => !busy && setConfirmDelete(null)} title="Hapus banner">
        {confirmDelete ? <div className="space-y-4">
          <p className="text-sm text-[var(--public-muted)]">Hapus banner <span className="font-semibold text-[var(--public-navy)]">{confirmDelete.title}</span>? Tindakan ini dicatat di audit log.</p>
          <div className="flex justify-end gap-2"><Button variant="soft" onClick={() => setConfirmDelete(null)} disabled={busy}>Batal</Button><Button variant="danger" onClick={() => void remove()} loading={busy}>Hapus</Button></div>
        </div> : null}
      </Modal>
    </div>
  );
};
