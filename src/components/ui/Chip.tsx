'use client';

import React from 'react';

type ChipProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  selected?: boolean;
};

export function Chip({ selected = false, className = '', type = 'button', ...props }: ChipProps) {
  return (
    <button
      type={type}
      aria-pressed={selected}
      className={[
        'inline-flex min-h-11 items-center justify-center rounded-[var(--public-radius-pill)] border px-4 text-sm font-semibold transition-colors duration-[var(--public-duration-fast)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--public-focus)] disabled:opacity-50 disabled:pointer-events-none',
        selected ? 'bg-[var(--public-blue-soft)] border-[var(--public-blue)] text-[var(--public-navy)]' : 'bg-white border-[var(--public-line)] text-[var(--public-muted)] hover:border-[var(--public-line-strong)] hover:text-[var(--public-navy)]',
        className,
      ].filter(Boolean).join(' ')}
      {...props}
    />
  );
}