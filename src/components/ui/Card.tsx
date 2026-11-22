import React from 'react';

type CardProps = React.HTMLAttributes<HTMLDivElement> & {
  interactive?: boolean;
  padding?: 'none' | 'sm' | 'md' | 'lg';
};

const paddingClasses = {
  none: '',
  sm: 'p-4',
  md: 'p-6',
  lg: 'p-6 sm:p-8',
};

export function Card({ interactive = false, padding = 'md', className = '', ...props }: CardProps) {
  return (
    <div
      className={[
        'bg-white/95 border border-[var(--public-line)] rounded-[var(--public-radius-xl)] shadow-[var(--public-shadow-sm)]',
        interactive ? 'transition-[transform,box-shadow,border-color] duration-[var(--public-duration-base)] ease-[var(--public-ease-standard)] hover:-translate-y-[3px] hover:border-[var(--public-line-strong)] hover:shadow-[var(--public-shadow-md)]' : '',
        paddingClasses[padding],
        className,
      ].filter(Boolean).join(' ')}
      {...props}
    />
  );
}