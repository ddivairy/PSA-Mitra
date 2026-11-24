'use client';

import React, { useId } from 'react';

type TextFieldProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'> & {
  label: string;
  hint?: string;
  error?: string;
  iconLeft?: React.ReactNode;
  iconRight?: React.ReactNode;
  containerClassName?: string;
  inputClassName?: string;
};

export const TextField = React.forwardRef<HTMLInputElement, TextFieldProps>(function TextField(
  { label, hint, error, iconLeft, iconRight, containerClassName = '', inputClassName = '', id, className = '', ...props },
  ref,
) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const hintId = hint ? `${inputId}-hint` : undefined;
  const errorId = error ? `${inputId}-error` : undefined;
  const describedBy = [errorId, hintId].filter(Boolean).join(' ') || undefined;

  return (
    <div className={['block', containerClassName].filter(Boolean).join(' ')}>
      <label htmlFor={inputId} className="block text-sm font-semibold text-[var(--public-navy,#0b2238)]">
        {label}
      </label>
      <div className="relative mt-2">
        {iconLeft ? <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6b8294]" aria-hidden="true">{iconLeft}</span> : null}
        <input
          ref={ref}
          id={inputId}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={['public-input w-full', iconLeft ? '!pl-11' : '', iconRight ? '!pr-12' : '', error ? '!border-rose-300 focus:!border-rose-400' : '', inputClassName, className].filter(Boolean).join(' ')}
          {...props}
        />
        {iconRight ? <span className="absolute right-1.5 top-1/2 -translate-y-1/2">{iconRight}</span> : null}
      </div>
      {error ? <p id={errorId} role="status" className="mt-2 text-xs leading-relaxed text-rose-700">{error}</p> : null}
      {hint ? <p id={hintId} className="mt-2 text-xs leading-relaxed text-[var(--public-muted,#557086)]">{hint}</p> : null}
    </div>
  );
});
