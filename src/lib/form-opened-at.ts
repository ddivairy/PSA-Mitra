'use client';

import { useCallback, useEffect, useRef } from 'react';

// Server menolak formulir yang terkirim kurang dari 2 detik setelah dibuka (penyaring bot),
// jadi yang dikirim harus waktu formulir dibuka, bukan waktu tombol kirim diklik.
export function useFormOpenedAt(isOpen = true) {
  const openedAt = useRef(0);
  useEffect(() => {
    if (isOpen) openedAt.current = Date.now();
  }, [isOpen]);
  return useCallback(() => String(openedAt.current), []);
}
