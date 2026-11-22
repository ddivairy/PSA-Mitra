import React from 'react';

type BadgeTone = 'neutral' | 'blue' | 'success' | 'warning' | 'danger';

const toneClasses: Record<BadgeTone, string> = {
  neutral: 'bg-slate-100 text-slate-700 border-slate-200',
  blue: 'bg-[var(--public-blue-soft)] text-[var(--public-blue-strong)] border-[#bfdbf3]',
  success: 'bg-[var(--public-success-soft)] text-emerald-700 border-emerald-200',
  warning: 'bg-[var(--public-warning-soft)] text-amber-700 border-amber-200',
  danger: 'bg-[var(--public-danger-soft)] text-rose-700 border-rose-200',
};

type BadgeProps = React.HTMLAttributes<HTMLSpanElement> & {
  tone?: BadgeTone;
};

export function Badge({ tone = 'neutral', className = '', ...props }: BadgeProps) {
  return <span className={['inline-flex items-center gap-1.5 rounded-[var(--public-radius-pill)] border px-2.5 py-1 text-xs font-semibold', toneClasses[tone], className].filter(Boolean).join(' ')} {...props} />;
}