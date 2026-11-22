import React from 'react';

type SectionHeaderProps = {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
  align?: 'left' | 'center';
  className?: string;
  titleAs?: 'h1' | 'h2' | 'h3';
};

export function SectionHeader({ eyebrow, title, description, action, align = 'left', className = '', titleAs: Title = 'h2' }: SectionHeaderProps) {
  const center = align === 'center';
  return (
    <div className={[center ? 'text-center' : 'text-left', className].filter(Boolean).join(' ')}>
      {eyebrow ? <p className={['public-eyebrow', center ? 'justify-center before:hidden' : ''].filter(Boolean).join(' ')}>{eyebrow}</p> : null}
      <div className={[action ? 'flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between' : '', center ? 'items-center' : ''].filter(Boolean).join(' ')}>
        <div className={center ? 'mx-auto max-w-3xl' : 'max-w-3xl'}>
          <Title className="mt-3 font-[family-name:var(--font-display)] text-3xl font-bold tracking-tight text-[var(--public-navy)] sm:text-4xl">{title}</Title>
          {description ? <p className="mt-3 text-base leading-relaxed text-[var(--public-muted)]">{description}</p> : null}
        </div>
        {action ? <div className={center ? 'sm:self-center' : ''}>{action}</div> : null}
      </div>
    </div>
  );
}