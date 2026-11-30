'use client';

import React, { useState } from 'react';
import { AlertCircle, ArrowRight, UserCheck } from 'lucide-react';
import { Program } from '../../types';
import { Modal } from '../common/Modal';

interface VolunteerApplyModalProps {
  program: Program | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (emailStatus: 'sent' | 'failed' | 'unknown') => void;
}

export const VolunteerApplyModal: React.FC<VolunteerApplyModalProps> = ({
  program,
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [province, setProvince] = useState('');
  const [city, setCity] = useState('');
  const [motivation, setMotivation] = useState('');
  const [q1, setQ1] = useState('');
  const [q2, setQ2] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!program) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!fullName.trim() || !email.trim() || !phone.trim() || !city.trim() || !province.trim()) {
      setErrorMsg('Lengkapi identitas dan domisili Anda.');
      return;
    }
    if (motivation.trim().length < 10) {
      setErrorMsg('Mohon jelaskan motivasi Anda mendaftar program ini.');
      return;
    }
    if (!agreed) {
      setErrorMsg('Anda wajib menyetujui komitmen kehadiran dan tata tertib kegiatan.');
      return;
    }

    setIsSubmitting(true);
    const answers: Record<string, string> = {};
    if (q1.trim()) answers['Pengalaman terkait'] = q1.trim();
    if (q2.trim()) answers['Ketersediaan waktu'] = q2.trim();
    try {
      const response = await fetch(`/api/public/programs/${encodeURIComponent(program.id)}/applications`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullName, email, phone, province, city, motivation, answers, company_fax: '', submitted_at: String(Date.now()) }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Pendaftaran gagal dikirim.');
      onSuccess(result.emailStatus === 'sent' ? 'sent' : result.emailStatus === 'unknown' ? 'unknown' : 'failed');
      onClose();
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : 'Pendaftaran gagal dikirim.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Daftar Program Relawan"
      subtitle={`Program: ${program.title}`}
      maxWidth="2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <div aria-hidden="true" hidden>
          <label>Fax<input tabIndex={-1} autoComplete="off" name="company_fax" value="" readOnly /></label>
          <label>Timestamp<input tabIndex={-1} autoComplete="off" name="submitted_at" value={String(Date.now())} readOnly /></label>
        </div>
        <div className="rounded-2xl border border-[#d7e4ee] bg-[#f7fbff] p-4 sm:p-5">
          <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-[var(--public-navy)]">
            <UserCheck size={18} className="text-[var(--public-blue)]" aria-hidden="true" />
            <span>Data pendaftar</span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm font-medium text-[#35546a]">Nama lengkap<input aria-label="Nama lengkap" autoComplete="name" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Nama lengkap" required maxLength={160} className="public-input mt-1.5" /></label>
            <label className="block text-sm font-medium text-[#35546a]">Email aktif<input aria-label="Email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nama@email.com" required maxLength={254} className="public-input mt-1.5" /></label>
            <label className="block text-sm font-medium text-[#35546a]">Nomor WhatsApp<input aria-label="Nomor WhatsApp" type="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="08xxxxxxxxxx" required maxLength={40} className="public-input mt-1.5" /></label>
            <label className="block text-sm font-medium text-[#35546a]">Provinsi<input aria-label="Provinsi" value={province} onChange={(e) => setProvince(e.target.value)} placeholder="Provinsi" required maxLength={120} className="public-input mt-1.5" /></label>
            <label className="block text-sm font-medium text-[#35546a] sm:col-span-2">Kota / Kabupaten<input aria-label="Kota atau kabupaten" value={city} onChange={(e) => setCity(e.target.value)} placeholder="Kota / kabupaten" required maxLength={120} className="public-input mt-1.5" /></label>
          </div>
        </div>

        {errorMsg && (
          <div role="alert" className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
            <AlertCircle size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}

        <label className="block text-sm font-semibold text-[var(--public-navy)]">
          Motivasi mengikuti program <span className="text-rose-600">*</span>
          <textarea
            rows={4}
            value={motivation}
            onChange={(e) => setMotivation(e.target.value)}
            placeholder="Jelaskan alasan Anda tertarik dan kontribusi yang ingin Anda berikan."
            required
            className="public-textarea mt-2"
          />
          <span className="mt-1 block text-xs font-normal text-[#60798d]">Tulis minimal beberapa kalimat yang jelas.</span>
        </label>

        <div className="space-y-4 border-t border-[#dce8f1] pt-5">
          <h4 className="text-sm font-bold text-[var(--public-navy)]">Pertanyaan tambahan penyelenggara</h4>
          <label className="block text-sm font-medium text-[#35546a]">
            Pengalaman terkait (opsional)
            <input type="text" value={q1} onChange={(e) => setQ1(e.target.value)} placeholder="Contoh: pernah mengajar, kegiatan lapangan, dsb." className="public-input mt-1.5" />
          </label>
          <label className="block text-sm font-medium text-[#35546a]">
            Catatan ketersediaan waktu (opsional)
            <input type="text" value={q2} onChange={(e) => setQ2(e.target.value)} placeholder="Konfirmasi ketersediaan sesuai jadwal program." className="public-input mt-1.5" />
          </label>
        </div>

        <label className="flex items-start gap-3 rounded-xl border border-[#d7e4ee] bg-white p-4 text-sm text-[#476276]">
          <input
            type="checkbox"
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
            className="mt-1 h-4 w-4 rounded border-slate-300 text-[var(--public-blue)]"
          />
          <span>Saya menyatakan data yang diisi benar dan berkomitmen mengikuti rangkaian program dengan penuh tanggung jawab.</span>
        </label>

        <div className="flex flex-col-reverse gap-3 border-t border-[var(--public-line)] pt-5 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} className="public-btn-secondary !rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--public-focus)]">
            Batal
          </button>
          <button type="submit" disabled={isSubmitting} className="public-btn-primary !rounded-xl disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--public-focus)]">
            {isSubmitting ? <span>Mengirim pendaftaran...</span> : <><span>Kirim pendaftaran</span><ArrowRight size={16} aria-hidden="true" /></>}
          </button>
        </div>
      </form>
    </Modal>
  );
};
