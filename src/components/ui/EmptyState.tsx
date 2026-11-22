import React from 'react';

type EmptyStateProps = {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
};

export function EmptyState({ icon, title, description, action, className = '' }: EmptyStateProps) {
  return (
    <div className={['rounded-[var(--public-radius-xl)] border border-dashed border-[var(--public-line-strong)] bg-[var(--public-surface-alt)] px-6 py-12 text-center', className].filter(Boolean).join(' ')}>
      {icon ? <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--public-blue-soft)] text-[var(--public-blue)]">{icon}</div> : null}
      <h3 className="font-[family-name:var(--font-display)] text-xl font-bold tracking-tight text-[var(--public-navy)]">{title}</h3>
      {description ? <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-[var(--public-muted)]">{description}</p> : null}
      {action ? <div className="mt-6 flex justify-center">{action}</div> : null}
    </div>
  );
}