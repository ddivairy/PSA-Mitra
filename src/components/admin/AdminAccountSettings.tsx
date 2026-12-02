'use client';

import React, { useEffect, useState } from 'react';
import { createClientSupabaseClient } from '@/lib/supabase/client';
import { useApp } from '@/src/context/AppContext';
import { Button, Card, TextField, useToast } from '@/src/components/ui';

function messageFrom(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

export const AdminAccountSettings: React.FC = () => {
  const { currentUser, setAuthenticatedUser } = useApp();
  const { toast } = useToast();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [saving, setSaving] = useState(false);
  const [resetBusy, setResetBusy] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{ name?: string; phone?: string }>({});

  useEffect(() => {
    setName(currentUser?.name ?? '');
    setPhone(currentUser?.phone ?? '');
    setFieldErrors({});
  }, [currentUser?.id]);

  if (!currentUser) {
    return (
      <div className="py-8 px-4 sm:px-6 lg:px-8">
        <Card padding="lg">
          <h1 className="text-xl font-bold text-[var(--public-navy)]">Pengaturan Akun</h1>
          <p className="mt-2 text-sm leading-relaxed text-[var(--public-muted)]" role="alert">
            Sesi akun tidak ditemukan. Muat ulang halaman atau masuk kembali.
          </p>
        </Card>
      </div>
    );
  }

  const saveProfile = async (event: React.FormEvent) => {
    event.preventDefault();
    const trimmedName = name.trim();
    const trimmedPhone = phone.trim();
    const errors: { name?: string; phone?: string } = {};

    if (trimmedName.length < 2) errors.name = 'Nama minimal 2 karakter.';
    if (trimmedPhone && trimmedPhone.length < 6) errors.phone = 'Nomor telepon minimal 6 karakter.';
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    const supabase = createClientSupabaseClient();
    if (!supabase) {
      toast({ tone: 'error', title: 'Konfigurasi tidak tersedia', message: 'Konfigurasi Supabase belum lengkap.' });
      return;
    }

    setSaving(true);
    try {
      const { error } = await supabase.auth.updateUser({
        data: { full_name: trimmedName, name: trimmedName, phone: trimmedPhone },
      });
      if (error) throw error;

      setAuthenticatedUser({ ...currentUser, name: trimmedName, phone: trimmedPhone });
      toast({ tone: 'success', title: 'Profil diperbarui', message: 'Nama dan nomor telepon akun sudah disimpan.' });
    } catch (error) {
      toast({ tone: 'error', title: 'Profil gagal disimpan', message: messageFrom(error, 'Perubahan profil gagal disimpan.') });
    } finally {
      setSaving(false);
    }
  };

  const sendResetLink = async () => {
    const supabase = createClientSupabaseClient();
    if (!supabase) {
      toast({ tone: 'error', title: 'Konfigurasi tidak tersedia', message: 'Konfigurasi Supabase belum lengkap.' });
      return;
    }
    if (!currentUser.email) {
      toast({ tone: 'error', title: 'Email tidak tersedia', message: 'Akun ini belum memiliki email yang bisa dipakai untuk reset.' });
      return;
    }

    setResetBusy(true);
    try {
      const redirectTo = `${window.location.origin}/auth/callback?next=%2F%3Fauth%3Drecovery`;
      const { error } = await supabase.auth.resetPasswordForEmail(currentUser.email, { redirectTo });
      if (error) throw error;
      toast({
        tone: 'success',
        title: 'Tautan reset dikirim',
        message: `Periksa ${currentUser.email} jika akun dapat menerima email reset.`,
      });
    } catch (error) {
      toast({ tone: 'error', title: 'Reset gagal dikirim', message: messageFrom(error, 'Tautan reset gagal dikirim.') });
    } finally {
      setResetBusy(false);
    }
  };

  return (
    <div className="py-8 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl space-y-6">
        <header>
          <h1 className="text-2xl font-bold text-[var(--public-navy)]">Pengaturan Akun</h1>
          <p className="mt-2 text-sm leading-relaxed text-[var(--public-muted)]">
            Perbarui nama dan nomor telepon yang tampil di workspace. Email tidak dapat diubah dari portal, dan role akun hanya dapat diubah oleh super admin.
          </p>
        </header>

        <Card padding="lg">
          <h2 className="text-lg font-bold text-[var(--public-navy)]">Data profil</h2>
          <form className="mt-5 space-y-5" onSubmit={saveProfile}>
            <TextField
              label="Nama lengkap"
              value={name}
              onChange={(event) => setName(event.target.value)}
              autoComplete="name"
              maxLength={120}
              error={fieldErrors.name}
              required
            />
            <TextField
              label="Email"
              value={currentUser.email}
              readOnly
              autoComplete="email"
              hint="Email akun tidak dapat diubah dari halaman ini."
            />
            <TextField
              label="Nomor telepon"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              autoComplete="tel"
              inputMode="tel"
              maxLength={32}
              error={fieldErrors.phone}
              hint="Biarkan kosong jika tidak ingin mengubah nomor yang tersimpan."
            />
            <div className="flex justify-end">
              <Button type="submit" variant="success" loading={saving}>Simpan perubahan</Button>
            </div>
          </form>
        </Card>

        <Card padding="lg">
          <h2 className="text-lg font-bold text-[var(--public-navy)]">Kata sandi</h2>
          <p className="mt-2 text-sm leading-relaxed text-[var(--public-muted)]">
            Kirim tautan reset ke email akun. Setelah tautan dibuka, buat kata sandi baru melalui halaman pemulihan.
          </p>
          <Button type="button" variant="soft" className="mt-5" loading={resetBusy} onClick={() => void sendResetLink()}>
            Kirim tautan reset
          </Button>
        </Card>
      </div>
    </div>
  );
};
