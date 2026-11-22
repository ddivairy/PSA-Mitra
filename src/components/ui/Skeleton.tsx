import React from 'react';

type SkeletonProps = React.HTMLAttributes<HTMLDivElement> & {
  rounded?: 'sm' | 'md' | 'lg' | 'pill';
};

const roundedClasses = {
  sm: 'rounded-[var(--public-radius-sm)]',
  md: 'rounded-[var(--public-radius-md)]',
  lg: 'rounded-[var(--public-radius-lg)]',
  pill: 'rounded-[var(--public-radius-pill)]',
};

export function Skeleton({ className = '', rounded = 'md', ...props }: SkeletonProps) {
  return <div aria-hidden="true" className={['bg-slate-200/80 motion-safe:animate-pulse', roundedClasses[rounded], className].filter(Boolean).join(' ')} {...props} />;
}