'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { AlertCircle, ArrowLeft, ArrowRight, CheckCircle2, FileImage } from 'lucide-react';
import { Program, ProgramCategory, ProgramFormat } from '../../types';
import { useApp } from '../../context/AppContext';
import { Modal } from '../common/Modal';
import { Button, Stepper, TextField, useToast } from '../ui';
import { INDONESIA_REGIONS } from '../../data/indonesiaRegions';

interface CreateProposalModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  existingProgram?: Program;
}

const STEPS = [
  { id: 'info', label: 'Info Dasar' },
  { id: 'schedule', label: 'Kuota & Jadwal' },
  { id: 'location', label: 'Lokasi & Format' },
  { id: 'media', label: 'Poster & PIC' },
  { id: 'review', label: 'Review' },
];

const CATEGORIES: ProgramCategory[] = ['Pendidikan', 'Lingkungan', 'Kesehatan', 'Pemberdayaan Masyarakat', 'Teknologi & Digital'];

export const CreateProposalModal: React.FC<CreateProposalModalProps> = ({ isOpen, onClose, onSuccess, existingProgram }) => {
  const { createProgramProposal, currentUser, partners } = useApp();
  const { toast } = useToast();
  const partnerOrg = partners.find(p => p.id === currentUser?.orgId);

  const [step, setStep] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ProgramCategory>('Pendidikan');
  const [summary, setSummary] = useState('');
  const [description, setDescription] = useState('');
  const [objectivesText, setObjectivesText] = useState('');
  const [targetQuota, setTargetQuota] = useState(25);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [deadline, setDeadline] = useState('');
  const [schedule, setSchedule] = useState('');
  const [format, setFormat] = useState<ProgramFormat>('offline');
  const [province, setProvince] = useState('DKI Jakarta');
  const [city, setCity] = useState('Jakarta Selatan');
  const [address, setAddress] = useState('');
  const [requirementsText, setRequirementsText] = useState('');
  const [accessibilityInfo, setAccessibilityInfo] = useState('');
  const [picName, setPicName] = useState('');
  const [picContact, setPicContact] = useState('');
  const [selectedImage, setSelectedImage] = useState('/images/program_youth_mentoring_1791874040738.jpg');
  const [uploadingImage, setUploadingImage] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setStep(0); setErrorMsg(''); setSaving(false);
    if (!existingProgram) {
      setTitle(''); setCategory('Pendidikan'); setSummary(''); setDescription(''); setObjectivesText('');
      setTargetQuota(25); setStartDate(''); setEndDate(''); setDeadline(''); setSchedule('');
      setFormat('offline'); setProvince('DKI Jakarta'); setCity('Jakarta Selatan'); setAddress('');
      setRequirementsText(''); setAccessibilityInfo('');
      setPicName(partnerOrg?.picName || currentUser?.name || '');
      setPicContact(partnerOrg ? `${partnerOrg.picPhone} / ${partnerOrg.picEmail}` : currentUser?.email || '');
      setSelectedImage('/images/program_youth_mentoring_1791874040738.jpg');
      return;
    }
    setTitle(existingProgram.title); setCategory(existingProgram.category); setSummary(existingProgram.summary);
    setDescription(existingProgram.description); setObjectivesText(existingProgram.objectives.join('\n'));
    setTargetQuota(existingProgram.targetQuota); setStartDate(existingProgram.startDate); setEndDate(existingProgram.endDate);
    setDeadline(existingProgram.deadline); setSchedule(existingProgram.schedule); setFormat(existingProgram.format);
    setProvince(existingProgram.province || 'DKI Jakarta'); setCity(existingProgram.city || 'Jakarta Selatan');
    setAddress(existingProgram.address || ''); setRequirementsText(existingProgram.requirements.join('\n'));
    setAccessibilityInfo(existingProgram.accessibilityInfo || ''); setPicName(existingProgram.picName);
    setPicContact(existingProgram.picContact); setSelectedImage(existingProgram.image);
  }, [existingProgram, isOpen, partnerOrg, currentUser]);

  const availableCities = useMemo(() => INDONESIA_REGIONS.find(r => r.province === province)?.cities || [], [province]);

  const uploadCoverImage = async (file?: File) => {
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 2 * 1024 * 1024) {
      setErrorMsg('Gunakan gambar JPG, PNG, atau WebP maksimal 2 MB.');
      return;
    }
    setUploadingImage(true); setErrorMsg('');
    try {
      const form = new FormData();
      form.set('file', file);
      const response = await fetch('/api/partner/program-media', { method: 'POST', body: form });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unggah gambar gagal.');
      setSelectedImage(result.imageUrl);
      toast({ tone: 'success', title: 'Gambar diunggah', message: 'Poster program berhasil disimpan.' });
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : 'Unggah gambar gagal.');
    } finally { setUploadingImage(false); }
  };

  const validateStep = (currentStep: number) => {
    if (currentStep === 0) {
      if (!title.trim() || !summary.trim() || !description.trim()) return 'Lengkapi judul, ringkasan, dan deskripsi program.';
    }
    if (currentStep === 1) {
      if (!Number.isInteger(Number(targetQuota)) || Number(targetQuota) < 0) return 'Kuota target harus angka valid.';
      if (!startDate || !endDate || !deadline || !schedule.trim()) return 'Lengkapi tanggal mulai, selesai, batas pendaftaran, dan jadwal.';
      if (startDate > endDate) return 'Tanggal mulai tidak boleh setelah tanggal selesai.';
      if (deadline > startDate) return 'Batas pendaftaran tidak boleh setelah tanggal mulai.';
    }
    if (currentStep === 2) {
      if (format !== 'online' && (!province || !city)) return 'Provinsi dan kota wajib diisi untuk program offline/hybrid.';
      if (format === 'offline' && !address.trim()) return 'Alamat wajib diisi untuk program offline.';
    }
    if (currentStep === 3) {
      if (!picName.trim() || !picContact.trim()) return 'Lengkapi nama dan kontak PIC.';
      if (!selectedImage) return 'Pilih atau unggah poster/gambar program.';
    }
    return '';
  };

  const handleNext = () => {
    const message = validateStep(step);
    setErrorMsg(message);
    if (!message) setStep(s => Math.min(s + 1, STEPS.length - 1));
  };

  const persistProposal = async (saveAs: 'draft' | 'submitted') => {
    for (let i = 0; i < STEPS.length - 1; i += 1) {
      const message = validateStep(i);
      if (message) { setStep(i); setErrorMsg(message); return; }
    }
    if (!partnerOrg?.id) { setErrorMsg('Organisasi mitra tidak ditemukan.'); return; }
    setSaving(true); setErrorMsg('');
    const objectives = objectivesText.split('\n').map(s => s.trim()).filter(Boolean);
    const requirements = requirementsText.split('\n').map(s => s.trim()).filter(Boolean);
    const res = await createProgramProposal({
      partnerId: partnerOrg.id, partnerName: partnerOrg.name, title, category, summary, description,
      objectives: objectives.length ? objectives : ['Meningkatkan dampak sosial di komunitas target'],
      format, province: format !== 'online' ? province : undefined, city: format !== 'online' ? city : undefined,
      address: format === 'offline' ? address : undefined, startDate, endDate: endDate || startDate, schedule,
      targetQuota: Number(targetQuota), requirements: requirements.length ? requirements : ['Berkomitmen dan bertanggung jawab'],
      accessibilityInfo: accessibilityInfo || undefined, deadline, picName, picContact, image: selectedImage,
    }, { id: existingProgram?.id, saveAs });
    setSaving(false);
    if (!res.success) { setErrorMsg(res.message || 'Proposal gagal disimpan.'); return; }
    toast({ tone: 'success', title: saveAs === 'draft' ? 'Draf disimpan' : 'Proposal dikirim', message: saveAs === 'draft' ? 'Draf proposal berhasil disimpan.' : 'Proposal dikirim untuk review admin PSA.' });
    onSuccess(); onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={existingProgram ? 'Edit Proposal Program' : 'Ajukan Proposal Program Baru'} subtitle="Proposal ditinjau Admin PSA sebelum dipublikasikan." maxWidth="3xl">
      <div className="space-y-5">
        <Stepper steps={STEPS} current={step} />
        {existingProgram?.proposalStatus === 'revision_required' && existingProgram.reviewNotes && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900" role="status">
            <p className="font-semibold">Catatan revisi admin</p>
            <p className="mt-1 whitespace-pre-wrap">{existingProgram.reviewNotes}</p>
          </div>
        )}
        {errorMsg && <div role="alert" className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700"><AlertCircle size={16} className="mt-0.5 shrink-0" /><span>{errorMsg}</span></div>}

        <form onSubmit={(e) => { e.preventDefault(); void persistProposal('submitted'); }} className="space-y-4">
          {step === 0 && <div className="space-y-4">
            <TextField label="Judul Program" value={title} onChange={e => setTitle(e.target.value)} required maxLength={200} />
            <label className="block text-sm font-medium text-slate-700">Kategori <span className="text-rose-500">*</span>
              <select value={category} onChange={e => setCategory(e.target.value as ProgramCategory)} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm">{CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}</select>
            </label>
            <TextField label="Ringkasan" value={summary} onChange={e => setSummary(e.target.value)} required maxLength={1500} hint="Tampil pada kartu program." />
            <label className="block text-sm font-medium text-slate-700">Deskripsi Lengkap <span className="text-rose-500">*</span>
              <textarea rows={5} value={description} onChange={e => setDescription(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" maxLength={12000} />
            </label>
            <label className="block text-sm font-medium text-slate-700">Tujuan/Output (satu per baris)
              <textarea rows={3} value={objectivesText} onChange={e => setObjectivesText(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
            </label>
          </div>}

          {step === 1 && <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField label="Kuota Target Relawan" type="number" min={0} max={100000} value={String(targetQuota)} onChange={e => setTargetQuota(Number(e.target.value))} required />
              <TextField label="Jadwal Kegiatan" value={schedule} onChange={e => setSchedule(e.target.value)} required maxLength={2000} placeholder="Contoh: Sabtu, 08.00-12.00 WIB" />
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <TextField label="Tanggal Mulai" type="date" value={startDate} onChange={e => setStartDate(e.target.value)} required />
              <TextField label="Tanggal Selesai" type="date" value={endDate} onChange={e => setEndDate(e.target.value)} required />
              <TextField label="Batas Pendaftaran" type="date" value={deadline} onChange={e => setDeadline(e.target.value)} required />
            </div>
          </div>}

          {step === 2 && <div className="space-y-4">
            <label className="block text-sm font-medium text-slate-700">Format Kegiatan <span className="text-rose-500">*</span>
              <select value={format} onChange={e => setFormat(e.target.value as ProgramFormat)} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm">
                <option value="offline">Tatap Muka (Offline)</option><option value="online">Daring (Online)</option><option value="hybrid">Hybrid</option>
              </select>
            </label>
            {format !== 'online' && <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-medium text-slate-700">Provinsi
                <select value={province} onChange={e => { setProvince(e.target.value); const cities = INDONESIA_REGIONS.find(r => r.province === e.target.value)?.cities || []; setCity(cities[0] || ''); }} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm">
                  {INDONESIA_REGIONS.map(r => <option key={r.province} value={r.province}>{r.province}</option>)}
                </select>
              </label>
              <label className="block text-sm font-medium text-slate-700">Kota/Kabupaten
                <select value={city} onChange={e => setCity(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm">{availableCities.map(c => <option key={c} value={c}>{c}</option>)}</select>
              </label>
            </div>}
            {format === 'offline' && <TextField label="Alamat Lengkap" value={address} onChange={e => setAddress(e.target.value)} required />}
            <label className="block text-sm font-medium text-slate-700">Persyaratan Relawan (satu per baris)
              <textarea rows={3} value={requirementsText} onChange={e => setRequirementsText(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
            </label>
            <TextField label="Informasi Aksesibilitas (Opsional)" value={accessibilityInfo} onChange={e => setAccessibilityInfo(e.target.value)} maxLength={500} />
          </div>}

          {step === 3 && <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField label="Nama PIC" value={picName} onChange={e => setPicName(e.target.value)} required maxLength={120} />
              <TextField label="Kontak PIC" value={picContact} onChange={e => setPicContact(e.target.value)} required maxLength={200} hint="Telepon/email PIC." />
            </div>
            <div className="space-y-2">
              <p className="text-sm font-medium text-slate-700">Poster/Gambar Program <span className="text-rose-500">*</span></p>
              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
                  <FileImage size={16} />{uploadingImage ? 'Mengunggah...' : 'Unggah gambar'}
                  <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={uploadingImage} onChange={e => { void uploadCoverImage(e.target.files?.[0]); e.currentTarget.value = ''; }} />
                </label>
                <span className="text-xs text-slate-500">JPG, PNG, atau WebP. Maks 2 MB. Validasi server diterapkan.</span>
              </div>
              {selectedImage && <img src={selectedImage} alt="Pratinjau poster program" className="h-44 w-full rounded-xl border object-cover" />}
              <div className="grid grid-cols-3 gap-2">
                {['/images/program_youth_mentoring_1791874040738.jpg', '/images/program_mangrove_restoration_1791874041219.jpg', '/images/hero_volunteer_community_1791874040463.jpg'].map(img => (
                  <button key={img} type="button" onClick={() => setSelectedImage(img)} className={`overflow-hidden rounded-lg border-2 ${selectedImage === img ? 'border-blue-600' : 'border-slate-200'}`}>
                    <img src={img} alt="Pilihan gambar program" className="h-20 w-full object-cover" />
                  </button>
                ))}
              </div>
            </div>
          </div>}

          {step === 4 && <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
            <div><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Review Proposal</p><h3 className="text-lg font-bold text-slate-900">{title || '-'}</h3><p>{category} · {format}</p></div>
            <dl className="grid gap-3 sm:grid-cols-2">
              <div><dt className="text-xs text-slate-500">Jadwal</dt><dd>{schedule || '-'} ({startDate || '-'} s/d {endDate || '-'})</dd></div>
              <div><dt className="text-xs text-slate-500">Batas pendaftaran</dt><dd>{deadline || '-'}</dd></div>
              <div><dt className="text-xs text-slate-500">Kuota</dt><dd>{targetQuota} relawan</dd></div>
              <div><dt className="text-xs text-slate-500">Lokasi</dt><dd>{format === 'online' ? 'Online' : `${city}, ${province}`}</dd></div>
              <div className="sm:col-span-2"><dt className="text-xs text-slate-500">PIC</dt><dd>{picName} · {picContact}</dd></div>
              <div className="sm:col-span-2"><dt className="text-xs text-slate-500">Ringkasan</dt><dd className="whitespace-pre-wrap">{summary}</dd></div>
            </dl>
            <p className="rounded-lg bg-blue-50 p-3 text-xs text-blue-900">Simpan sebagai draf untuk melanjutkan nanti, atau ajukan untuk ditinjau Admin PSA.</p>
          </div>}

          <div className="flex items-center justify-between border-t border-slate-200 pt-4">
            <div>              {step > 0 && <Button type="button" variant="secondary" onClick={() => setStep(s => s - 1)}><ArrowLeft size={14} /> Kembali</Button>}</div>
            <div className="flex items-center gap-2">
              <Button type="button" variant="ghost" onClick={onClose}>Batal</Button>
              {step < STEPS.length - 1 ? (
                <Button type="button" onClick={handleNext}>Lanjut <ArrowRight size={14} /></Button>
              ) : (
                <>
                  <Button type="button" variant="secondary" disabled={saving || uploadingImage} onClick={() => void persistProposal('draft')}>Simpan Draf</Button>
                  <Button type="submit" disabled={saving || uploadingImage}><CheckCircle2 size={14} />{existingProgram?.proposalStatus === 'revision_required' ? 'Kirim Ulang' : 'Ajukan Proposal'}</Button>
                </>
              )}
            </div>
          </div>
        </form>
      </div>
    </Modal>
  );
};