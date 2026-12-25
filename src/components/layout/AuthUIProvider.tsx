'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { AuthModal, type AuthMode } from '@/src/components/public/AuthModal';
import { useApp } from '@/src/context/AppContext';
import { getPostLoginRedirect } from '@/src/lib/public-navigation';
import { createClientSupabaseClient } from '@/lib/supabase/client';
import { parseAuthHash } from '@/lib/auth/recovery-hash.mjs';

interface AuthUIContextValue {
  openAuth: (mode?: AuthMode) => void;
  closeAuth: () => void;
}

const AuthUIContext = createContext<AuthUIContextValue | null>(null);

export function useAuthUI() {
  const value = useContext(AuthUIContext);
  if (!value) throw new Error('useAuthUI must be used inside AuthUIProvider');
  return value;
}

export function AuthUIProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { clearProfile } = useApp();
  const [isOpen, setIsOpen] = useState(false);
  const [mode, setMode] = useState<AuthMode>('login');
  const [initialError, setInitialError] = useState('');

  const openAuth = useCallback((nextMode: AuthMode = 'login') => {
    setMode(nextMode);
    setIsOpen(true);
  }, []);

  const closeAuth = useCallback(() => setIsOpen(false), []);

  useEffect(() => {
    const parsed = parseAuthHash(window.location.hash);
    if (parsed.kind === 'none') return;
    window.history.replaceState(null, '', window.location.pathname);
    if (parsed.kind === 'error') {
      setInitialError(parsed.code === 'otp_expired'
        ? 'Tautan email tidak valid atau sudah kedaluwarsa. Minta admin mengirim ulang satu kali, lalu buka email terbaru hanya sekali.'
        : 'Tautan masuk tidak dapat diproses. Coba minta tautan baru dari admin.');
      setMode('login');
      setIsOpen(true);
      return;
    }
    const supabase = createClientSupabaseClient();
    if (!supabase) {
      setInitialError('Konfigurasi autentikasi browser belum tersedia.');
      setMode('login');
      setIsOpen(true);
      return;
    }
    void supabase.auth.setSession({ access_token: parsed.accessToken, refresh_token: parsed.refreshToken }).then(({ error }) => {
      if (error) {
        setInitialError('Sesi dari tautan email tidak dapat dipulihkan. Minta admin mengirim ulang tautan setup password.');
        setMode('login');
      } else {
        setInitialError('');
        setMode('recovery_password');
      }
      setIsOpen(true);
    });
  }, []);

  useEffect(() => {
    const authQuery = new URLSearchParams(window.location.search).get('auth');
    if (authQuery === 'reset-error') {
      setInitialError('Tautan reset tidak dapat diproses. Minta admin mengirim ulang tautan setup password.');
      setMode('login');
      setIsOpen(true);
      router.replace(window.location.pathname);
      return;
    }
    if (authQuery !== 'login' && authQuery !== 'recovery' && authQuery !== 'force_password') return;
    setInitialError('');
    setMode(authQuery === 'recovery' ? 'recovery_password' : authQuery === 'force_password' ? 'force_password' : 'login');
    setIsOpen(true);
    router.replace(window.location.pathname);
  }, [pathname, router]);

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if (event.ctrlKey && event.shiftKey && event.key.toLowerCase() === 'a') {
        event.preventDefault();
        openAuth('login');
      }
    };
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, [openAuth]);

  const handleSuccess = useCallback((newRole: 'volunteer' | 'partner' | 'admin' | 'staf_internal' | 'magang' | 'super_admin') => {
    if (process.env.NEXT_PUBLIC_PORTAL_VOLUNTEER_ENABLED !== 'true' && newRole === 'volunteer') {
      clearProfile();
      router.replace('/?portal=disabled');
      return;
    }
    router.push(getPostLoginRedirect(newRole));
  }, [clearProfile, router]);

  return (
    <AuthUIContext.Provider value={{ openAuth, closeAuth }}>
      {children}
      <AuthModal
        isOpen={isOpen}
        onClose={closeAuth}
        initialMode={mode}
        initialError={initialError}
        onSuccess={handleSuccess}
      />
    </AuthUIContext.Provider>
  );
}
