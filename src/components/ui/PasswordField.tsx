'use client';

import React, { useId, useState } from 'react';
import { Eye, EyeOff, Lock } from 'lucide-react';

type PasswordFieldProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type' | 'size'> & {
  label: string;
  hint?: string;
  error?: string;
  containerClassName?: string;
  inputClassName?: string;
  labelExtra?: React.ReactNode;
  defaultVisible?: boolean;
};

export const PasswordField = React.forwardRef<HTMLInputElement, PasswordFieldProps>(function PasswordField(
  { label, hint, error, containerClassName = '', inputClassName = '', labelExtra, defaultVisible = false, id, className = '', autoComplete, ...props },
  ref,
) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const [visible, setVisible] = useState(defaultVisible);
  const hintId = hint ? `${inputId}-hint` : undefined;
  const errorId = error ? `${inputId}-error` : undefined;
  const describedBy = [errorId, hintId].filter(Boolean).join(' ') || undefined;

  return (
    <div className={['block', containerClassName].filter(Boolean).join(' ')}>
      <div className="flex items-center justify-between gap-3">
        <label htmlFor={inputId} className="block text-sm font-semibold text-[var(--public-navy,#0b2238)]">
          {label}
        </label>
        {labelExtra ? <div className="shrink-0">{labelExtra}</div> : null}
      </div>
      <div className="relative mt-2">
        <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6b8294]" aria-hidden="true">
          <Lock size={18} />
        </span>
        <input
          ref={ref}
          id={inputId}
          type={visible ? 'text' : 'password'}
          autoComplete={autoComplete ?? 'current-password'}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={['public-input w-full !pl-11 !pr-12', error ? '!border-rose-300 focus:!border-rose-400' : '', inputClassName, className].filter(Boolean).join(' ')}
          {...props}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-pressed={visible}
          aria-label={visible ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
          className="absolute right-1 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-lg text-[#557086] transition-colors hover:bg-[#f2f8fc] hover:text-[var(--public-navy,#0b2238)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--public-focus,#3479c5)]"
        >
          {visible ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
        </button>
      </div>
      {error ? <p id={errorId} role="status" className="mt-2 text-xs leading-relaxed text-rose-700">{error}</p> : null}
      {hint ? <p id={hintId} className="mt-2 text-xs leading-relaxed text-[var(--public-muted,#557086)]">{hint}</p> : null}
    </div>
  );
});
