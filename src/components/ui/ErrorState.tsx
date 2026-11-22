'use client';

import React from 'react';
import { AlertCircle, RefreshCcw } from 'lucide-react';
import { Button } from './Button';

type ErrorStateProps = {
  title?: string;
  description: string;
  onRetry?: () => void;
  retryLabel?: string;
  className?: string;
};

export function ErrorState({ title = 'Terjadi kesalahan', description, onRetry, retryLabel = 'Coba lagi', className = '' }: ErrorStateProps) {
  return (
    <div role="alert" className={['rounded-[var(--public-radius-xl)] border border-rose-200 bg-rose-50 px-6 py-10 text-center', className].filter(Boolean).join(' ')}>
      <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-rose-600">
        <AlertCircle size={26} aria-hidden="true" />
      </div>
      <h3 className="font-[family-name:var(--font-display)] text-xl font-bold tracking-tight text-[var(--public-navy)]">{title}</h3>
      <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-rose-700/90">{description}</p>
      {onRetry ? (
        <div className="mt-6 flex justify-center">
          <Button variant="secondary" onClick={onRetry} iconLeft={<RefreshCcw size={16} aria-hidden="true" />}>
            {retryLabel}
          </Button>
        </div>
      ) : null}
    </div>
  );
}