'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

export type ToastTone = 'success' | 'error' | 'info';
export type ToastInput = { title?: string; message: string; tone?: ToastTone; duration?: number };
type ToastItem = ToastInput & { id: string; tone: ToastTone; duration: number };

type ToastContextValue = {
  toast: (input: ToastInput) => void;
  dismiss: (id: string) => void;
};

const ToastContext = createContext<ToastContextValue | null>(null);

const toneStyles: Record<ToastTone, string> = {
  success: 'border-emerald-200 bg-white text-[var(--public-navy)]',
  error: 'border-rose-200 bg-white text-[var(--public-navy)]',
  info: 'border-[var(--public-line-strong)] bg-white text-[var(--public-navy)]',
};

const toneIcon: Record<ToastTone, React.ReactNode> = {
  success: <CheckCircle2 size={18} className="text-emerald-600" aria-hidden="true" />,
  error: <AlertCircle size={18} className="text-rose-600" aria-hidden="true" />,
  info: <Info size={18} className="text-[var(--public-blue)]" aria-hidden="true" />,
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const timers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  const dismiss = useCallback((id: string) => {
    const timer = timers.current.get(id);
    if (timer) clearTimeout(timer);
    timers.current.delete(id);
    setItems((current) => current.filter((item) => item.id !== id));
  }, []);

  const toast = useCallback((input: ToastInput) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const item: ToastItem = { id, tone: input.tone ?? 'info', duration: input.duration ?? 3600, ...input };
    setItems((current) => [...current, item]);
    if (item.duration > 0) {
      timers.current.set(id, setTimeout(() => dismiss(id), item.duration));
    }
  }, [dismiss]);

  useEffect(() => () => { timers.current.forEach(clearTimeout); timers.current.clear(); }, []);
  const value = useMemo(() => ({ toast, dismiss }), [toast, dismiss]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div aria-live="polite" aria-atomic="false" className="pointer-events-none fixed inset-x-0 top-4 z-[70] flex flex-col items-center gap-2 px-4 sm:items-end sm:px-6">
        {items.map((item) => (
          <div key={item.id} role={item.tone === 'error' ? 'alert' : 'status'} className={['pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-[var(--public-radius-md)] border p-4 shadow-[var(--public-shadow-md)]', toneStyles[item.tone]].join(' ')}>
            <div className="mt-0.5 shrink-0">{toneIcon[item.tone]}</div>
            <div className="min-w-0 flex-1">
              {item.title ? <p className="text-sm font-semibold">{item.title}</p> : null}
              <p className="text-sm leading-relaxed text-[var(--public-muted)]">{item.message}</p>
            </div>
            <button type="button" onClick={() => dismiss(item.id)} className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-[var(--public-muted)] hover:bg-slate-100 hover:text-[var(--public-navy)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--public-focus)]" aria-label="Tutup notifikasi">
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside ToastProvider');
  return ctx;
}