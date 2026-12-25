'use client';

import React, { useEffect, useState } from 'react';
import { Mail, ShieldAlert } from 'lucide-react';
import { Modal } from '../common/Modal';
import { useApp } from '../../context/AppContext';
import { createClientSupabaseClient } from '../../../lib/supabase/client';
import type { PartnerOrganization, User } from '../../types';
import { Button } from '../ui/Button';
import { TextField } from '../ui/TextField';
import { PasswordField } from '../ui/PasswordField';

type ProfilePayload = {
  role: 'admin' | 'partner' | 'volunteer' | 'staf_internal' | 'magang' | 'super_admin';
  profile: { id: string; name: string; email: string; phone?: string; verified?: boolean; orgId?: string };
  organization?: { id: string; user_id: string; name: string; type: PartnerOrganization['type']; sector: string; description?: string; website?: string; address?: string; province: string; city: string; pic_name: string; pic_role: string; pic_phone: string; pic_email: string; collaboration_reason?: string; collaboration_focus?: string[]; collaboration_objective?: string; target_impact?: string; offered_contribution?: string; collaboration_period?: string; status: PartnerOrganization['status']; review_notes?: string; created_at: string };
  mustChangePassword?: boolean;
  error?: string;
};

export type AuthMode = 'login' | 'recovery_password' | 'force_password';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialMode?: AuthMode;
  initialError?: string;
  onSuccess: (role: 'volunteer' | 'partner' | 'admin' | 'staf_internal' | 'magang' | 'super_admin') => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose, initialMode = 'login', initialError = '', onSuccess }) => {
  const { setAuthenticatedUser, clearProfile } = useApp();
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRequestingReset, setIsRequestingReset] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setMode(initialMode);
    setErrorMsg(initialError);
    setSuccessMsg('');
  }, [isOpen, initialMode, initialError]);

  const activateProfile = (profile: ProfilePayload) => {
    const raw = profile.profile;
    const role = profile.role;
    const user: User = { id: raw.id, name: raw.name, email: raw.email, phone: raw.phone || '', role, verified: Boolean(raw.verified), orgId: raw.orgId };
    const org = profile.organization;
    const organization: PartnerOrganization | undefined = org ? {
      id: org.id, userId: org.user_id, name: org.name, type: org.type, sector: org.sector,
      description: org.description || '', website: org.website || undefined, address: org.address || '',
      province: org.province, city: org.city, picName: org.pic_name, picRole: org.pic_role,
      picPhone: org.pic_phone, picEmail: org.pic_email, collaborationReason: org.collaboration_reason || '',
      collaborationFocus: org.collaboration_focus || [], collaborationObjective: org.collaboration_objective || '',
      targetImpact: org.target_impact || '', offeredContribution: org.offered_contribution || '',
      collaborationPeriod: org.collaboration_period || '', documents: [], status: org.status,
      reviewNotes: org.review_notes || undefined, history: [], createdAt: org.created_at,
    } : undefined;
    setAuthenticatedUser(user, organization);
    onSuccess(role);
    onClose();
  };

  const handleLoginSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    if (!loginEmail.trim() || !loginPassword) { setErrorMsg('Masukkan email/username dan kata sandi terlebih dahulu.'); return; }
    setIsSubmitting(true);
    try {
      const signInResponse = await fetch('/api/auth/login', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail.trim(), password: loginPassword }),
      });
      const signIn = await signInResponse.json() as { error?: string };
      if (!signInResponse.ok) {
        setErrorMsg(signInResponse.status === 401 ? 'Email/username atau kata sandi salah.' : signIn.error || 'Login tidak dapat diproses. Coba lagi nanti.');
        return;
      }
      const response = await fetch('/api/auth/profile', { cache: 'no-store' });
      const profile = (await response.json()) as ProfilePayload;
      if (!response.ok || !['admin', 'partner', 'volunteer', 'staf_internal', 'magang', 'super_admin'].includes(profile.role)) {
        await createClientSupabaseClient()?.auth.signOut();
        clearProfile();
        setErrorMsg(profile.error || 'Profil PSA akun ini belum tersedia.');
        return;
      }
      if (profile.role === 'volunteer' && process.env.NEXT_PUBLIC_PORTAL_VOLUNTEER_ENABLED !== 'true') {
        await createClientSupabaseClient()?.auth.signOut();
        clearProfile();
        setErrorMsg('Portal Relawan sedang dinonaktifkan sementara.');
        return;
      }
      if (profile.mustChangePassword) { setMode('force_password'); return; }
      activateProfile(profile);
    } finally {
      setIsSubmitting(false);
    }
  };

  const askLoginWithNewPassword = () => {
    setLoginPassword('');
    setNewPassword('');
    setMode('login');
    setSuccessMsg('Kata sandi berhasil disimpan. Silakan masuk dengan kata sandi baru.');
  };

  const finishPasswordChange = async (event: React.FormEvent) => {
    event.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    if (newPassword.length < 8) { setErrorMsg('Kata sandi baru minimal 8 karakter.'); return; }
    setIsSubmitting(true);
    try {
      if (mode === 'force_password') {
        const changeResponse = await fetch('/api/auth/change-password-complete', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ oldPassword: loginPassword, newPassword }),
        });
        const result = await changeResponse.json() as { error?: string; reauthRequired?: boolean };
        if (!changeResponse.ok) { setErrorMsg(result.error || 'Gagal menyimpan perubahan sandi.'); return; }
        if (result.reauthRequired) { askLoginWithNewPassword(); return; }
      } else {
        const response = await fetch('/api/auth/complete-recovery', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ newPassword }),
        });
        const result = await response.json() as { error?: string; reauthRequired?: boolean };
        if (!response.ok) { setErrorMsg(result.error || 'Gagal menyimpan kata sandi baru.'); return; }
        if (result.reauthRequired) { askLoginWithNewPassword(); return; }
      }
      const response = await fetch('/api/auth/profile', { cache: 'no-store' });
      const profile = (await response.json()) as ProfilePayload;
      if (!response.ok) { setErrorMsg(profile.error || 'Profil akun tidak dapat dimuat.'); return; }
      activateProfile(profile);
    } finally {
      setIsSubmitting(false);
    }
  };

  const requestPasswordReset = async () => {
    setErrorMsg('');
    setSuccessMsg('');
    if (!loginEmail.trim()) { setErrorMsg('Masukkan email akun untuk menerima tautan reset.'); return; }
    setIsRequestingReset(true);
    try {
      const response = await fetch('/api/auth/reset-request', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail.trim() }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) { setErrorMsg(result.error || 'Permintaan reset tidak dapat diproses.'); return; }
      setSuccessMsg(`Jika email terdaftar, tautan reset akan dikirim ke ${loginEmail.trim()}.`);
    } finally {
      setIsRequestingReset(false);
    }
  };

  const title = mode === 'force_password' ? 'Ganti Kata Sandi Awal' : mode === 'recovery_password' ? 'Atur Ulang Kata Sandi' : 'Masuk ke Platform PSA';
  const subtitle = mode === 'login' ? 'Gunakan akun PSA Anda untuk mengakses portal.' : 'Lindungi akun dengan kata sandi baru.';

  return (
    <Modal isOpen={isOpen} onClose={() => { if (mode !== 'force_password') onClose(); }} title={title} subtitle={subtitle} maxWidth="md">
      <div aria-live="polite" className="space-y-4">
        {errorMsg && (
          <div role="alert" className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
            <ShieldAlert size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}
        {successMsg && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">{successMsg}</p>}
      </div>

      {mode === 'login' && (
        <form onSubmit={handleLoginSubmit} className="mt-4 space-y-4" noValidate>
          <TextField
            label="Alamat Email"
            type="email"
            autoComplete="username"
            value={loginEmail}
            onChange={(e) => setLoginEmail(e.target.value)}
            placeholder="nama@email.com"
            required
            iconLeft={<Mail size={18} />}
          />

          <PasswordField
            label="Kata Sandi"
            autoComplete="current-password"
            value={loginPassword}
            onChange={(e) => setLoginPassword(e.target.value)}
            required
            labelExtra={(
              <button
                type="button"
                onClick={requestPasswordReset}
                disabled={isRequestingReset || isSubmitting}
                className="inline-flex min-h-11 items-center rounded-lg px-2 text-xs font-semibold text-[var(--public-blue,#3479c5)] transition-colors hover:bg-blue-50 hover:text-[var(--public-blue-strong,#2868ad)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--public-focus,#3479c5)] disabled:opacity-55"
              >
                {isRequestingReset ? 'Mengirim...' : 'Lupa sandi?'}
              </button>
            )}
          />

          <Button type="submit" className="!w-full !rounded-xl !border-emerald-700 !bg-emerald-700 !text-white !shadow-[0_8px_24px_rgba(4,120,87,0.28)] hover:!bg-emerald-800 focus-visible:!outline-emerald-700" loading={isSubmitting}>
            {isSubmitting ? 'Memproses...' : 'Masuk'}
          </Button>
        </form>
      )}

      {(mode === 'force_password' || mode === 'recovery_password') && (
        <form onSubmit={finishPasswordChange} className="mt-4 space-y-4" noValidate={false}>
          <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            {mode === 'force_password'
              ? 'Demi keamanan, buat kata sandi baru sebelum menggunakan portal mitra.'
              : 'Masukkan kata sandi baru untuk menyelesaikan reset akun.'}
          </p>
          {mode === 'force_password' && (
            <PasswordField
              label="Kata sandi saat ini"
              autoComplete="current-password"
              required
              value={loginPassword}
              onChange={(e) => setLoginPassword(e.target.value)}
            />
          )}
          <PasswordField
            label="Kata sandi baru"
            autoComplete="new-password"
            minLength={8}
            required
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            hint="Minimal 8 karakter."
          />
          <Button type="submit" className="!w-full !rounded-xl" loading={isSubmitting}>
            {isSubmitting ? 'Menyimpan...' : 'Simpan dan lanjutkan'}
          </Button>
        </form>
      )}
    </Modal>
  );
};
