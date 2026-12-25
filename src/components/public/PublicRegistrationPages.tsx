'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, Building2, CheckCircle2, FileText, Mail, Phone, UserRound, UploadCloud, Trash2, AlertCircle, Pencil, Send } from 'lucide-react';
import { Reveal } from './ui/Reveal';
import { Stepper } from '@/src/components/ui/Stepper';
import { Button } from '@/src/components/ui/Button';
import { LEGAL_CONTACT_EMAIL, LEGAL_VERSION } from '@/lib/legal/consent.mjs';
import { PUBLIC_ROUTES } from '../../lib/public-navigation';

function RegistrationFrame({ title, description, eyebrow, children }: { title: string; description: string; eyebrow: string; children: React.ReactNode }) {
  return (
    <div className="pb-16 sm:pb-20">
      <section className="public-container pt-8 sm:pt-12">
        <div className="mx-auto max-w-3xl">
          <Reveal>
            <Link href="/" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-[var(--public-blue)] hover:text-[#245f9b]">
              <ArrowLeft size={16} aria-hidden="true" /> Kembali ke beranda
            </Link>
          </Reveal>
          <Reveal className="public-card mt-5 p-6 sm:p-8 lg:p-10" delay={0.03}>
            <p className="public-eyebrow">{eyebrow}</p>
            <h1 className="mt-3 font-[family-name:var(--font-display)] text-3xl font-bold tracking-tight text-[var(--public-navy)] sm:text-4xl">{title}</h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[var(--public-muted)] sm:text-base">{description}</p>
            <div className="mt-8">{children}</div>
          </Reveal>
        </div>
      </section>
    </div>
  );
}

function SubmissionNotice({ title, email, note }: { title: string; email: string; note?: string }) {
  return (
    <div className="py-8 text-center sm:py-10">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
        <CheckCircle2 size={34} aria-hidden="true" />
      </div>
      <h2 className="mt-5 font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight text-[var(--public-navy)]">{title}</h2>
      <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-[var(--public-muted)] sm:text-base">
        Data sudah tercatat untuk email <strong className="text-[var(--public-navy)]">{email}</strong>. Admin PSA akan meninjau pengajuan dan menghubungi Anda melalui kanal follow-up.
      </p>
      {note ? <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-[var(--public-muted)]">{note}</p> : null}
      <Link href="/" className="public-btn-primary mt-7">Kembali ke beranda</Link>
    </div>
  );
}

function Field({ label, children, className = '' }: { label: React.ReactNode; children: React.ReactNode; className?: string }) {
  return <label className={`block text-sm font-medium text-[#35546a] ${className}`}>{label}<div className="mt-1.5">{children}</div></label>;
}

export function VolunteerRegistrationPage() {
  const [form, setForm] = useState({ fullName: '', email: '', phone: '', province: '', city: '', motivation: '' });
  const [terms, setTerms] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [submittedEmail, setSubmittedEmail] = useState('');

  const update = (field: keyof typeof form, value: string) => setForm(current => ({ ...current, [field]: value }));
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    if (!terms) { setError('Anda harus menyetujui Ketentuan Penggunaan dan Kebijakan Privasi.'); return; }
    setBusy(true);
    try {
      const response = await fetch('/api/public/volunteer-registrations', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullName: form.fullName.trim(), email: form.email.trim(), phone: form.phone.trim(), province: form.province.trim(), city: form.city.trim(), motivation: form.motivation.trim(), company_fax: '', submitted_at: String(Date.now()) }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Pendaftaran relawan gagal disimpan.');
      setSubmittedEmail(form.email.trim());
    } catch (err) { setError(err instanceof Error ? err.message : 'Pendaftaran relawan gagal disimpan.'); }
    finally { setBusy(false); }
  };

  return (
    <RegistrationFrame eyebrow="Daftar relawan" title="Pendaftaran Relawan" description="Isi data diri dan motivasi Anda. Tim PSA akan meninjau pendaftaran dan menghubungi Anda melalui kanal follow-up.">
      {submittedEmail ? <SubmissionNotice title="Pendaftaran relawan diterima" email={submittedEmail} /> : (
        <form onSubmit={submit} className="space-y-5">
          <div aria-hidden="true" hidden>
            <label>Fax<input tabIndex={-1} autoComplete="off" name="company_fax" value="" readOnly /></label>
            <label>Timestamp<input tabIndex={-1} autoComplete="off" name="submitted_at" value={String(Date.now())} readOnly /></label>
          </div>
          {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</p>}
          <Field label="Nama lengkap"><input className="public-input" required value={form.fullName} onChange={e => update('fullName', e.target.value)} autoComplete="name" /></Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Email"><input className="public-input" type="email" required value={form.email} onChange={e => update('email', e.target.value)} autoComplete="email" /></Field>
            <Field label="Nomor WhatsApp"><input className="public-input" type="tel" required value={form.phone} onChange={e => update('phone', e.target.value)} autoComplete="tel" /></Field>
            <Field label="Provinsi"><input className="public-input" required value={form.province} onChange={e => update('province', e.target.value)} /></Field>
            <Field label="Kota/Kabupaten"><input className="public-input" required value={form.city} onChange={e => update('city', e.target.value)} /></Field>
          </div>
          <Field label="Motivasi menjadi relawan"><textarea className="public-textarea" required maxLength={4000} rows={5} value={form.motivation} onChange={e => update('motivation', e.target.value)} /></Field>
          <label className="flex items-start gap-3 rounded-xl border border-[#d7e4ee] bg-[#f7fbff] p-4 text-sm text-[#476276]">
            <input type="checkbox" checked={terms} onChange={e => setTerms(e.target.checked)} className="mt-1 h-4 w-4 rounded border-slate-300 text-[var(--public-blue)]" />
            <span>Saya menyetujui Ketentuan Penggunaan dan Kebijakan Privasi data PSA.</span>
          </label>
          <button disabled={busy} className="public-btn-primary w-full sm:w-auto disabled:cursor-not-allowed disabled:opacity-60">
            {busy ? 'Mengirim...' : 'Kirim Pendaftaran'} {!busy && <ArrowRight size={16} aria-hidden="true" />}
          </button>
        </form>
      )}
    </RegistrationFrame>
  );
}

/* ─── Partner Registration (TAHAP 3d) ─── */

type PartnerForm = {
  picName: string; organizationName: string; email: string; phone: string; type: string;
  sector: string; province: string; city: string; picRole: string; description: string; website: string; address: string;
};

const DRAFT_KEY = 'psa:partner-registration-draft:v1';
const DRAFT_FIELDS: (keyof PartnerForm)[] = ['organizationName', 'type', 'sector', 'province', 'city', 'website', 'address', 'description'];
const ALLOWED_DOC_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];
const MAX_DOC_BYTES = 10 * 1024 * 1024;
const STEPS = [
  { label: 'Profil Organisasi', description: 'Informasi dasar organisasi' },
  { label: 'Kontak PIC', description: 'Narahubung resmi' },
  { label: 'Dokumen', description: 'Berkas pendukung' },
  { label: 'Review', description: 'Periksa & kirim' },
];
const emptyForm: PartnerForm = { picName: '', organizationName: '', email: '', phone: '', type: 'corporate', sector: '', province: '', city: '', picRole: '', description: '', website: '', address: '' };
const typeLabels: Record<string, string> = { corporate: 'Perusahaan', foundation: 'Yayasan', community: 'Komunitas', university: 'Perguruan tinggi', school: 'Sekolah' };

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function readDraft(): Partial<PartnerForm> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.sessionStorage.getItem(DRAFT_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const out: Partial<PartnerForm> = {};
    DRAFT_FIELDS.forEach((key) => { if (typeof parsed[key] === 'string') out[key] = parsed[key] as string; });
    if (out.type && !typeLabels[out.type]) out.type = 'corporate';
    return out;
  } catch { return {}; }
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return <p id={id} role="status" className="mt-1.5 flex items-center gap-1.5 text-xs text-rose-600"><AlertCircle size={13} aria-hidden="true" />{message}</p>;
}

function inputClass(hasError: boolean) {
  return `public-input ${hasError ? '!border-rose-400 !bg-rose-50/30 focus:!border-rose-500 focus:!ring-rose-100' : ''}`;
}

export function PartnerRegistrationPage() {
  const [form, setForm] = useState<PartnerForm>(emptyForm);
  const [document, setDocument] = useState<File | null>(null);
  const [terms, setTerms] = useState(false);
  const [legalConsentAccepted, setLegalConsentAccepted] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [submittedEmail, setSubmittedEmail] = useState('');
  const [step, setStep] = useState(0);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [docError, setDocError] = useState('');
  const [dirty, setDirty] = useState(false);
  const draftLoaded = useRef(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Load draft (non-sensitive only) on mount
  useEffect(() => {
    if (draftLoaded.current) return;
    draftLoaded.current = true;
    const draft = readDraft();
    if (Object.keys(draft).length > 0) {
      setForm((current) => ({ ...current, ...draft }));
    }
  }, []);

  // Persist non-sensitive draft
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const draft: Record<string, string> = {};
    DRAFT_FIELDS.forEach((key) => { draft[key] = form[key]; });
    try { window.sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft)); } catch { /* ignore quota */ }
  }, [form]);

  // beforeunload guard
  useEffect(() => {
    if (!dirty || submittedEmail) return;
    const handler = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [dirty, submittedEmail]);

  const update = (field: keyof PartnerForm, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
    setDirty(true);
    setFieldErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  };

  const validateStep = (targetStep: number): boolean => {
    const errs: Record<string, string> = {};
    const email = form.email.trim();
    const phone = form.phone.trim();
    if (targetStep === 0) {
      if (!form.organizationName.trim()) errs.organizationName = 'Nama organisasi wajib diisi.';
      if (!form.type) errs.type = 'Pilih jenis organisasi.';
      if (!form.sector.trim()) errs.sector = 'Sektor organisasi wajib diisi.';
      if (!form.province.trim()) errs.province = 'Provinsi wajib diisi.';
      if (!form.city.trim()) errs.city = 'Kota/kabupaten wajib diisi.';
      if (form.website.trim() && !/^https?:\/\/.+/i.test(form.website.trim())) errs.website = 'Gunakan URL valid yang diawali https://';
    }
    if (targetStep === 1) {
      if (!form.picName.trim()) errs.picName = 'Nama PIC wajib diisi.';
      if (!form.picRole.trim()) errs.picRole = 'Jabatan PIC wajib diisi.';
      if (!phone) errs.phone = 'Nomor WhatsApp PIC wajib diisi.';
      else if (phone.replace(/\D/g, '').length < 8) errs.phone = 'Nomor WhatsApp tampak terlalu pendek.';
      if (!email) errs.email = 'Email kerja PIC wajib diisi.';
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errs.email = 'Format email tidak valid.';
    }
    if (targetStep === 2) {
      if (docError) errs.document = docError;
    }
    setFieldErrors((prev) => ({ ...prev, ...errs }));
    return Object.keys(errs).length === 0;
  };

  const goNext = () => {
    setError('');
    if (!validateStep(step)) return;
    setStep((s) => Math.min(3, s + 1));
  };

  const goBack = () => { setError(''); setStep((s) => Math.max(0, s - 1)); };
  const jumpTo = (target: number) => { setError(''); setStep(target); };

  const onFileChange = (file: File | null) => {
    setDocError('');
    setFieldErrors((c) => { const n = { ...c }; delete n.document; return n; });
    if (!file) { setDocument(null); return; }
    if (!ALLOWED_DOC_TYPES.includes(file.type)) {
      setDocError('Format dokumen tidak didukung. Gunakan PDF, JPG, atau PNG.');
      setDocument(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }
    if (file.size > MAX_DOC_BYTES) {
      setDocError('Ukuran dokumen melebihi 10 MB. Pilih file yang lebih kecil.');
      setDocument(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }
    setDocument(file);
    setDirty(true);
  };

  const removeFile = () => {
    setDocument(null);
    setDocError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
    setDirty(true);
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    // Validate all previous steps before submit
    for (const s of [0, 1, 2]) { if (!validateStep(s)) { setStep(s); setError('Periksa kembali isian pada langkah yang ditandai.'); return; } }
    if (!terms) { setError('Mohon setujui Ketentuan Layanan Kemitraan sebelum mengirim.'); return; }
    if (!legalConsentAccepted) {
      setFieldErrors((current) => ({ ...current, legalConsentAccepted: 'Anda harus menyetujui Kebijakan Privasi dan Ketentuan Penggunaan sebelum mengirim.' }));
      setError('Mohon setujui Kebijakan Privasi dan Ketentuan Penggunaan sebelum mengirim.');
      return;
    }
    setBusy(true);
    try {
      const data = new FormData();
      // Preserve exact field keys and trim behavior
      const payload: Record<string, string> = {
        picName: form.picName.trim(), organizationName: form.organizationName.trim(), email: form.email.trim(),
        phone: form.phone.trim(), type: form.type, sector: form.sector.trim(), province: form.province.trim(),
        city: form.city.trim(), picRole: form.picRole.trim(), description: form.description.trim(),
        website: form.website.trim(), address: form.address.trim(),
      };
      Object.entries(payload).forEach(([key, value]) => data.set(key, value));
      data.set('company_fax', '');
      data.set('submitted_at', String(Date.now()));
      data.set('legalConsentAccepted', 'true');
      if (document) data.set('document', document);
      const response = await fetch('/api/public/partnership-applications', { method: 'POST', body: data });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Pengajuan mitra gagal disimpan.');
      try { window.sessionStorage.removeItem(DRAFT_KEY); } catch { /* ignore */ }
      setDirty(false);
      setSubmittedEmail(form.email.trim());
    } catch (err) { setError(err instanceof Error ? err.message : 'Pengajuan mitra gagal disimpan.'); }
    finally { setBusy(false); }
  };

  const reviewRows = useMemo(() => [
    { label: 'Nama organisasi', value: form.organizationName },
    { label: 'Jenis organisasi', value: typeLabels[form.type] || form.type },
    { label: 'Sektor', value: form.sector },
    { label: 'Provinsi / Kota', value: [form.province, form.city].filter(Boolean).join(', ') },
    { label: 'Website', value: form.website || '-' },
    { label: 'Alamat', value: form.address || '-' },
    { label: 'Profil singkat', value: form.description || '-' },
  ], [form]);

  const reviewContact = useMemo(() => [
    { label: 'Nama PIC', value: form.picName },
    { label: 'Jabatan PIC', value: form.picRole },
    { label: 'Nomor WhatsApp', value: form.phone },
    { label: 'Email kerja', value: form.email },
  ], [form]);

  const progressPct = ((step + 1) / STEPS.length) * 100;

  return (
    <div className="pb-16 sm:pb-20">
      <section className="public-container pt-8 sm:pt-12">
        <div className="mx-auto max-w-4xl">
          <Reveal>
            <Link href="/menjadi-mitra" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-[var(--public-blue)] hover:text-[#245f9b]">
              <ArrowLeft size={16} aria-hidden="true" /> Kembali ke info kemitraan
            </Link>
          </Reveal>

          <Reveal className="public-card mt-5 p-6 sm:p-8 lg:p-10" delay={0.03}>
            <p className="public-eyebrow">Pengajuan mitra</p>
            <h1 className="mt-3 font-[family-name:var(--font-display)] text-3xl font-bold tracking-tight text-[var(--public-navy)] sm:text-4xl">Pengajuan Kemitraan</h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[var(--public-muted)] sm:text-base">Lengkapi profil organisasi dan dokumen pendukung. Akun portal mitra dibuat setelah pengajuan disetujui admin PSA.</p>

            {submittedEmail ? (
              <SubmissionNotice
                title="Pengajuan kemitraan diterima"
                email={submittedEmail}
                note="Setelah disetujui, Supabase mengirim tautan akses one-time ke email PIC ini. Buka tautan tersebut untuk membuat kata sandi, lalu masuk lewat tombol Masuk."
              />
            ) : (
              <div className="mt-8">
                <div className="mb-6">
                  <div className="mb-3 flex items-center justify-between text-xs font-medium text-[var(--public-muted)]">
                    <span>Langkah {step + 1} dari {STEPS.length}</span>
                    <span>{Math.round(progressPct)}%</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-[var(--public-surface-alt)]" aria-hidden="true">
                    <div className="h-full rounded-full bg-[linear-gradient(90deg,#2d6eae,#5aa0d8)] transition-all duration-500 ease-out" style={{ width: `${progressPct}%` }} />
                  </div>
                </div>

                <Stepper steps={STEPS} current={step} className="mb-8 !xl:grid-cols-4" />

                {error && <p role="alert" className="mb-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</p>}

                <form onSubmit={submit} noValidate>
                  <div aria-hidden="true" hidden>
                    <label>Fax<input tabIndex={-1} autoComplete="off" name="company_fax" value="" readOnly /></label>
                    <label>Timestamp<input tabIndex={-1} autoComplete="off" name="submitted_at" value={String(Date.now())} readOnly /></label>
                  </div>
                  {step === 0 && (
                    <div className="space-y-5">
                      <div className="grid gap-5 sm:grid-cols-2">
                        <label className="block text-sm font-medium text-[#35546a]">
                          <span className="inline-flex items-center gap-2"><Building2 size={15} aria-hidden="true" /> Nama organisasi <span className="text-rose-500">*</span></span>
                          <div className="mt-1.5"><input className={inputClass(!!fieldErrors.organizationName)} value={form.organizationName} onChange={e => update('organizationName', e.target.value)} aria-invalid={!!fieldErrors.organizationName} aria-describedby={fieldErrors.organizationName ? 'err-organizationName' : undefined} autoComplete="organization" /></div>
                          <FieldError id="err-organizationName" message={fieldErrors.organizationName} />
                        </label>
                        <label className="block text-sm font-medium text-[#35546a]">
                          Jenis organisasi <span className="text-rose-500">*</span>
                          <div className="mt-1.5">
                            <select className={`public-select ${fieldErrors.type ? '!border-rose-400' : ''}`} value={form.type} onChange={e => update('type', e.target.value)} aria-invalid={!!fieldErrors.type}>
                              <option value="corporate">Perusahaan</option><option value="foundation">Yayasan</option><option value="community">Komunitas</option><option value="university">Perguruan tinggi</option><option value="school">Sekolah</option>
                            </select>
                          </div>
                          <FieldError id="err-type" message={fieldErrors.type} />
                        </label>
                        <label className="block text-sm font-medium text-[#35546a]">
                          Sektor organisasi <span className="text-rose-500">*</span>
                          <div className="mt-1.5"><input className={inputClass(!!fieldErrors.sector)} value={form.sector} onChange={e => update('sector', e.target.value)} aria-invalid={!!fieldErrors.sector} aria-describedby={fieldErrors.sector ? 'err-sector' : undefined} placeholder="Contoh: Pendidikan, Kesehatan, Lingkungan" /></div>
                          <FieldError id="err-sector" message={fieldErrors.sector} />
                        </label>
                        <label className="block text-sm font-medium text-[#35546a]">
                          Provinsi <span className="text-rose-500">*</span>
                          <div className="mt-1.5"><input className={inputClass(!!fieldErrors.province)} value={form.province} onChange={e => update('province', e.target.value)} aria-invalid={!!fieldErrors.province} aria-describedby={fieldErrors.province ? 'err-province' : undefined} autoComplete="address-level1" /></div>
                          <FieldError id="err-province" message={fieldErrors.province} />
                        </label>
                        <label className="block text-sm font-medium text-[#35546a]">
                          Kota/Kabupaten <span className="text-rose-500">*</span>
                          <div className="mt-1.5"><input className={inputClass(!!fieldErrors.city)} value={form.city} onChange={e => update('city', e.target.value)} aria-invalid={!!fieldErrors.city} aria-describedby={fieldErrors.city ? 'err-city' : undefined} autoComplete="address-level2" /></div>
                          <FieldError id="err-city" message={fieldErrors.city} />
                        </label>
                        <label className="block text-sm font-medium text-[#35546a]">
                          Website
                          <div className="mt-1.5"><input className={inputClass(!!fieldErrors.website)} type="url" placeholder="https://contoh.org" value={form.website} onChange={e => update('website', e.target.value)} aria-invalid={!!fieldErrors.website} aria-describedby={fieldErrors.website ? 'err-website' : undefined} autoComplete="url" /></div>
                          <FieldError id="err-website" message={fieldErrors.website} />
                        </label>
                      </div>
                      <label className="block text-sm font-medium text-[#35546a]">
                        Alamat organisasi
                        <div className="mt-1.5"><input className="public-input" value={form.address} onChange={e => update('address', e.target.value)} autoComplete="street-address" /></div>
                      </label>
                      <label className="block text-sm font-medium text-[#35546a]">
                        Profil singkat organisasi
                        <div className="mt-1.5"><textarea className="public-textarea" rows={4} maxLength={4000} value={form.description} onChange={e => update('description', e.target.value)} placeholder="Ceritakan fokus kegiatan dan dampak organisasi Anda." /></div>
                        <span className="mt-1 block text-xs text-[var(--public-muted-soft)]">{form.description.length}/4000</span>
                      </label>
                    </div>
                  )}

                  {step === 1 && (
                    <div className="grid gap-5 sm:grid-cols-2">
                      <label className="block text-sm font-medium text-[#35546a]">
                        <span className="inline-flex items-center gap-2"><UserRound size={15} aria-hidden="true" /> Nama PIC <span className="text-rose-500">*</span></span>
                        <div className="mt-1.5"><input className={inputClass(!!fieldErrors.picName)} value={form.picName} onChange={e => update('picName', e.target.value)} aria-invalid={!!fieldErrors.picName} aria-describedby={fieldErrors.picName ? 'err-picName' : undefined} autoComplete="name" /></div>
                        <FieldError id="err-picName" message={fieldErrors.picName} />
                      </label>
                      <label className="block text-sm font-medium text-[#35546a]">
                        Jabatan PIC <span className="text-rose-500">*</span>
                        <div className="mt-1.5"><input className={inputClass(!!fieldErrors.picRole)} value={form.picRole} onChange={e => update('picRole', e.target.value)} aria-invalid={!!fieldErrors.picRole} aria-describedby={fieldErrors.picRole ? 'err-picRole' : undefined} autoComplete="organization-title" /></div>
                        <FieldError id="err-picRole" message={fieldErrors.picRole} />
                      </label>
                      <label className="block text-sm font-medium text-[#35546a]">
                        <span className="inline-flex items-center gap-2"><Phone size={15} aria-hidden="true" /> Nomor WhatsApp PIC <span className="text-rose-500">*</span></span>
                        <div className="mt-1.5"><input className={inputClass(!!fieldErrors.phone)} type="tel" value={form.phone} onChange={e => update('phone', e.target.value)} aria-invalid={!!fieldErrors.phone} aria-describedby={fieldErrors.phone ? 'err-phone' : undefined} autoComplete="tel" inputMode="tel" placeholder="08xxxxxxxxxx" /></div>
                        <FieldError id="err-phone" message={fieldErrors.phone} />
                      </label>
                      <label className="block text-sm font-medium text-[#35546a]">
                        <span className="inline-flex items-center gap-2"><Mail size={15} aria-hidden="true" /> Email kerja PIC <span className="text-rose-500">*</span></span>
                        <div className="mt-1.5"><input className={inputClass(!!fieldErrors.email)} type="email" value={form.email} onChange={e => update('email', e.target.value)} aria-invalid={!!fieldErrors.email} aria-describedby={fieldErrors.email ? 'err-email' : undefined} autoComplete="email" placeholder="nama@organisasi.org" /></div>
                        <FieldError id="err-email" message={fieldErrors.email} />
                      </label>
                      <p className="sm:col-span-2 rounded-xl border border-blue-100 bg-blue-50/60 p-4 text-sm text-[var(--public-muted)]">
                        Data PIC digunakan untuk verifikasi dan follow-up. Pastikan email dan WhatsApp aktif.
                      </p>
                    </div>
                  )}

                  {step === 2 && (
                    <div className="space-y-5">
                      <div>
                        <p className="text-sm font-medium text-[#35546a]"><span className="inline-flex items-center gap-2"><FileText size={15} aria-hidden="true" /> Dokumen pendukung (opsional)</span></p>
                        <p className="mt-1 text-sm text-[var(--public-muted)]">Unggah legalitas atau profil lembaga. Format PDF/JPG/PNG, maksimal 10 MB.</p>

                        {!document ? (
                          <label className={`mt-4 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-colors ${docError ? 'border-rose-300 bg-rose-50/30' : 'border-[var(--public-line-strong)] bg-[var(--public-surface-alt)] hover:border-[rgba(42,125,193,0.4)] hover:bg-[#f0f7fd]'}`}>
                            <UploadCloud size={28} className="text-[var(--public-blue)]" aria-hidden="true" />
                            <span className="mt-3 text-sm font-semibold text-[var(--public-navy)]">Pilih file dokumen</span>
                            <span className="mt-1 text-xs text-[var(--public-muted)]">PDF, JPG, atau PNG · maks. 10 MB</span>
                            <input ref={fileInputRef} className="sr-only" type="file" accept="application/pdf,image/jpeg,image/png" onChange={e => onFileChange(e.target.files?.[0] || null)} aria-describedby={docError ? 'err-document' : undefined} />
                          </label>
                        ) : (
                          <div className="mt-4 flex items-center gap-4 rounded-2xl border border-[var(--public-line)] bg-[var(--public-surface-alt)] p-4">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--public-blue-soft)] text-[var(--public-blue)]"><FileText size={20} aria-hidden="true" /></div>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-semibold text-[var(--public-navy)]">{document.name}</p>
                              <p className="text-xs text-[var(--public-muted)]">{formatBytes(document.size)} · {document.type === 'application/pdf' ? 'PDF' : document.type === 'image/png' ? 'PNG' : 'JPG'}</p>
                            </div>
                            <button type="button" onClick={removeFile} className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl text-rose-600 hover:bg-rose-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--public-focus)]" aria-label={`Hapus file ${document.name}`}>
                              <Trash2 size={18} aria-hidden="true" />
                            </button>
                          </div>
                        )}
                        <FieldError id="err-document" message={docError} />
                      </div>
                    </div>
                  )}

                  {step === 3 && (
                    <div className="space-y-5">
                      <div className="rounded-2xl border border-[var(--public-line)] bg-white">
                        <div className="flex items-center justify-between border-b border-[var(--public-line)] px-5 py-4">
                          <h2 className="font-[family-name:var(--font-display)] text-base font-bold text-[var(--public-navy)]">Profil Organisasi</h2>
                          <button type="button" onClick={() => jumpTo(0)} className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-sm font-semibold text-[var(--public-blue)] hover:bg-[var(--public-blue-soft)]"><Pencil size={14} aria-hidden="true" /> Ubah</button>
                        </div>
                        <dl className="grid gap-x-6 gap-y-3 px-5 py-4 sm:grid-cols-2 text-sm">
                          {reviewRows.map((r) => (
                            <div key={r.label} className={r.label === 'Profil singkat' || r.label === 'Alamat' ? 'sm:col-span-2' : ''}>
                              <dt className="text-xs font-medium text-[var(--public-muted-soft)]">{r.label}</dt>
                              <dd className="mt-0.5 whitespace-pre-line break-words text-[var(--public-navy)]">{r.value || '-'}</dd>
                            </div>
                          ))}
                        </dl>
                      </div>

                      <div className="rounded-2xl border border-[var(--public-line)] bg-white">
                        <div className="flex items-center justify-between border-b border-[var(--public-line)] px-5 py-4">
                          <h2 className="font-[family-name:var(--font-display)] text-base font-bold text-[var(--public-navy)]">Kontak PIC</h2>
                          <button type="button" onClick={() => jumpTo(1)} className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-sm font-semibold text-[var(--public-blue)] hover:bg-[var(--public-blue-soft)]"><Pencil size={14} aria-hidden="true" /> Ubah</button>
                        </div>
                        <dl className="grid gap-x-6 gap-y-3 px-5 py-4 sm:grid-cols-2 text-sm">
                          {reviewContact.map((r) => (
                            <div key={r.label}>
                              <dt className="text-xs font-medium text-[var(--public-muted-soft)]">{r.label}</dt>
                              <dd className="mt-0.5 break-words text-[var(--public-navy)]">{r.value || '-'}</dd>
                            </div>
                          ))}
                        </dl>
                      </div>

                      <div className="rounded-2xl border border-[var(--public-line)] bg-white">
                        <div className="flex items-center justify-between border-b border-[var(--public-line)] px-5 py-4">
                          <h2 className="font-[family-name:var(--font-display)] text-base font-bold text-[var(--public-navy)]">Dokumen</h2>
                          <button type="button" onClick={() => jumpTo(2)} className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-sm font-semibold text-[var(--public-blue)] hover:bg-[var(--public-blue-soft)]"><Pencil size={14} aria-hidden="true" /> Ubah</button>
                        </div>
                        <div className="px-5 py-4 text-sm text-[var(--public-navy)]">
                          {document ? <span className="inline-flex items-center gap-2"><FileText size={15} className="text-[var(--public-blue)]" aria-hidden="true" />{document.name} <span className="text-[var(--public-muted)]">({formatBytes(document.size)})</span></span> : <span className="text-[var(--public-muted)]">Tidak ada dokumen dilampirkan.</span>}
                        </div>
                      </div>

                      <div className="rounded-xl border border-[var(--public-line)] bg-[#f7fbff] p-4 text-sm">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h2 className="font-semibold text-[var(--public-navy)]">Sebelum mengirim, ketahui penggunaan data Anda</h2>
                          <span className="rounded-full bg-[var(--public-blue-soft)] px-2.5 py-1 text-xs font-semibold text-[var(--public-navy)]">Versi {LEGAL_VERSION}</span>
                        </div>
                        <ul className="mt-3 list-disc space-y-1.5 pl-5 text-[var(--public-muted)]">
                          <li><strong className="font-semibold text-[var(--public-navy)]">Data yang dikumpulkan:</strong> nama organisasi, data PIC (nama, jabatan, WhatsApp, email kerja), dan dokumen pendukung yang Anda unggah.</li>
                          <li><strong className="font-semibold text-[var(--public-navy)]">Tujuan pemrosesan:</strong> meninjau, memverifikasi, dan menindaklanjuti pengajuan kemitraan ini.</li>
                          <li><strong className="font-semibold text-[var(--public-navy)]">Siapa yang melihat:</strong> admin dan pengelola PSA yang berwenang, serta penyedia layanan teknologi yang membantu menjalankan proses ini. Data PIC dan dokumen tidak ditampilkan kepada publik.</li>
                          <li><strong className="font-semibold text-[var(--public-navy)]">Penghapusan data:</strong> hubungi <a href={`mailto:${LEGAL_CONTACT_EMAIL}`} className="font-semibold text-[var(--public-blue)] underline underline-offset-2">{LEGAL_CONTACT_EMAIL}</a> untuk meminta akses, koreksi, atau penghapusan data.</li>
                        </ul>
                      </div>

                      <label className="flex items-start gap-3 rounded-xl border border-[var(--public-line)] bg-[#f7fbff] p-4 text-sm text-[var(--public-muted)]">
                        <input type="checkbox" checked={terms} onChange={e => { setTerms(e.target.checked); if (e.target.checked) setError(''); }} className="mt-1 h-4 w-4 rounded border-slate-300 text-[var(--public-blue)]" />
                        <span>Saya berwenang mewakili organisasi ini dan menyetujui Ketentuan Kemitraan PSA. <span className="text-rose-500">*</span></span>
                      </label>

                      <div>
                        <label className="flex items-start gap-3 rounded-xl border border-[var(--public-line)] bg-white p-4 text-sm text-[var(--public-muted)]">
                          <input
                            type="checkbox"
                            checked={legalConsentAccepted}
                            onChange={(e) => {
                              setLegalConsentAccepted(e.target.checked);
                              setFieldErrors((current) => {
                                if (!current.legalConsentAccepted) return current;
                                const next = { ...current };
                                delete next.legalConsentAccepted;
                                return next;
                              });
                              if (e.target.checked) setError('');
                            }}
                            aria-invalid={Boolean(fieldErrors.legalConsentAccepted)}
                            aria-describedby={fieldErrors.legalConsentAccepted ? 'legal-consent-error' : undefined}
                            className="mt-1 h-4 w-4 rounded border-slate-300 text-[var(--public-blue)]"
                          />
                          <span>Saya telah membaca dan menyetujui <Link href={PUBLIC_ROUTES.legalTerms} target="_blank" rel="noopener noreferrer" className="font-semibold text-[var(--public-blue)] underline underline-offset-2">Ketentuan Penggunaan</Link> dan <Link href={PUBLIC_ROUTES.legalPrivacy} target="_blank" rel="noopener noreferrer" className="font-semibold text-[var(--public-blue)] underline underline-offset-2">Kebijakan Privasi</Link>, memahami bahwa data penanggung jawab (PIC) dan dokumen yang saya kirim akan diproses untuk meninjau pengajuan ini, dan saya berwenang menyampaikan data tersebut. <span className="text-rose-500">*</span></span>
                        </label>
                        {fieldErrors.legalConsentAccepted && <p id="legal-consent-error" className="mt-2 text-sm text-rose-600">{fieldErrors.legalConsentAccepted}</p>}
                      </div>
                    </div>
                  )}

                  <div className="mt-8 flex flex-col-reverse gap-3 border-t border-[var(--public-line)] pt-6 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      {step > 0 ? (
                        <Button type="button" variant="secondary" onClick={goBack} iconLeft={<ArrowLeft size={16} aria-hidden="true" />}>Kembali</Button>
                      ) : <span />}
                    </div>
                    <div className="flex flex-col gap-3 sm:flex-row">
                      {step < 3 ? (
                        <Button type="button" onClick={goNext} iconRight={<ArrowRight size={16} aria-hidden="true" />}>Lanjut</Button>
                      ) : (
                        <Button type="submit" loading={busy} disabled={!legalConsentAccepted} iconRight={!busy ? <Send size={16} aria-hidden="true" /> : undefined}>
                          {busy ? 'Mengirim...' : 'Kirim Pengajuan Mitra'}
                        </Button>
                      )}
                    </div>
                  </div>
                </form>
              </div>
            )}
          </Reveal>
        </div>
      </section>
    </div>
  );
}
