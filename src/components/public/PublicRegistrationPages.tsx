'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, Building2, CheckCircle2, FileText, Mail, Phone, UserRound } from 'lucide-react';
import { Reveal } from './ui/Reveal';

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
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#557086] sm:text-base">{description}</p>
            <div className="mt-8">{children}</div>
          </Reveal>
        </div>
      </section>
    </div>
  );
}

function SubmissionNotice({ title, email }: { title: string; email: string }) {
  return (
    <div className="py-8 text-center sm:py-10">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
        <CheckCircle2 size={34} aria-hidden="true" />
      </div>
      <h2 className="mt-5 font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight text-[var(--public-navy)]">{title}</h2>
      <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-[#557086] sm:text-base">
        Data sudah tercatat untuk email <strong className="text-[var(--public-navy)]">{email}</strong>. Admin PSA akan meninjau pengajuan dan menghubungi Anda melalui kanal follow-up.
      </p>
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
        body: JSON.stringify({ fullName: form.fullName.trim(), email: form.email.trim(), phone: form.phone.trim(), province: form.province.trim(), city: form.city.trim(), motivation: form.motivation.trim() }),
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

export function PartnerRegistrationPage() {
  const [form, setForm] = useState({ picName: '', organizationName: '', email: '', phone: '', type: 'corporate', sector: '', province: '', city: '', picRole: '', description: '', website: '', address: '' });
  const [document, setDocument] = useState<File | null>(null);
  const [terms, setTerms] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [submittedEmail, setSubmittedEmail] = useState('');

  const update = (field: keyof typeof form, value: string) => setForm(current => ({ ...current, [field]: value }));
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    if (!terms) { setError('Mohon setujui Ketentuan Layanan Kemitraan.'); return; }
    setBusy(true);
    try {
      const data = new FormData();
      Object.entries(form).forEach(([key, value]) => data.set(key, value.trim()));
      if (document) data.set('document', document);
      const response = await fetch('/api/public/partnership-applications', { method: 'POST', body: data });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Pengajuan mitra gagal disimpan.');
      setSubmittedEmail(form.email.trim());
    } catch (err) { setError(err instanceof Error ? err.message : 'Pengajuan mitra gagal disimpan.'); }
    finally { setBusy(false); }
  };

  return (
    <RegistrationFrame eyebrow="Pengajuan mitra" title="Pengajuan Kemitraan" description="Lengkapi profil organisasi dan dokumen pendukung. Akun portal mitra dibuat setelah pengajuan disetujui admin PSA.">
      {submittedEmail ? <SubmissionNotice title="Pengajuan kemitraan diterima" email={submittedEmail} /> : (
        <form onSubmit={submit} className="space-y-5">
          {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</p>}
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label={<span className="inline-flex items-center gap-2"><UserRound size={15} aria-hidden="true" /> Nama PIC</span>}><input className="public-input" required value={form.picName} onChange={e => update('picName', e.target.value)} autoComplete="name" /></Field>
            <Field label={<span className="inline-flex items-center gap-2"><Building2 size={15} aria-hidden="true" /> Nama organisasi</span>}><input className="public-input" required value={form.organizationName} onChange={e => update('organizationName', e.target.value)} /></Field>
            <Field label="Jenis organisasi"><select className="public-select" value={form.type} onChange={e => update('type', e.target.value)}><option value="corporate">Perusahaan</option><option value="foundation">Yayasan</option><option value="community">Komunitas</option><option value="university">Perguruan tinggi</option><option value="school">Sekolah</option></select></Field>
            <Field label="Sektor organisasi"><input className="public-input" required value={form.sector} onChange={e => update('sector', e.target.value)} /></Field>
            <Field label="Provinsi"><input className="public-input" required value={form.province} onChange={e => update('province', e.target.value)} /></Field>
            <Field label="Kota/Kabupaten"><input className="public-input" required value={form.city} onChange={e => update('city', e.target.value)} /></Field>
            <Field label="Jabatan PIC"><input className="public-input" required value={form.picRole} onChange={e => update('picRole', e.target.value)} /></Field>
            <Field label={<span className="inline-flex items-center gap-2"><Phone size={15} aria-hidden="true" /> Nomor WhatsApp PIC</span>}><input className="public-input" type="tel" required value={form.phone} onChange={e => update('phone', e.target.value)} /></Field>
            <Field label={<span className="inline-flex items-center gap-2"><Mail size={15} aria-hidden="true" /> Email kerja PIC</span>}><input className="public-input" type="email" required value={form.email} onChange={e => update('email', e.target.value)} /></Field>
            <Field label="Website"><input className="public-input" type="url" placeholder="https://" value={form.website} onChange={e => update('website', e.target.value)} /></Field>
          </div>
          <Field label="Alamat organisasi"><input className="public-input" value={form.address} onChange={e => update('address', e.target.value)} /></Field>
          <Field label="Profil singkat organisasi"><textarea className="public-textarea" rows={4} maxLength={4000} value={form.description} onChange={e => update('description', e.target.value)} /></Field>
          <Field label={<span className="inline-flex items-center gap-2"><FileText size={15} aria-hidden="true" /> Dokumen pendukung (PDF/JPG/PNG, maksimal 10 MB)</span>}>
            <input className="block w-full text-sm text-[#476276] file:mr-4 file:min-h-11 file:rounded-xl file:border-0 file:bg-[var(--public-blue-soft)] file:px-4 file:py-2.5 file:font-semibold file:text-[var(--public-blue)] hover:file:bg-[#dcecf9]" type="file" accept="application/pdf,image/jpeg,image/png" onChange={e => setDocument(e.target.files?.[0] || null)} />
          </Field>
          <label className="flex items-start gap-3 rounded-xl border border-[#d7e4ee] bg-[#f7fbff] p-4 text-sm text-[#476276]">
            <input type="checkbox" checked={terms} onChange={e => setTerms(e.target.checked)} className="mt-1 h-4 w-4 rounded border-slate-300 text-[var(--public-blue)]" />
            <span>Saya berwenang mewakili organisasi ini dan menyetujui Ketentuan Kemitraan PSA.</span>
          </label>
          <button disabled={busy} className="public-btn-primary w-full sm:w-auto disabled:cursor-not-allowed disabled:opacity-60">
            {busy ? 'Mengirim...' : 'Kirim Pengajuan Mitra'} {!busy && <ArrowRight size={16} aria-hidden="true" />}
          </button>
        </form>
      )}
    </RegistrationFrame>
  );
}
