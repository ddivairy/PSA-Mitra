'use client';

import React from 'react';
import Link from 'next/link';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';

type CommonProps = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  iconLeft?: React.ReactNode;
  iconRight?: React.ReactNode;
  className?: string;
  children?: React.ReactNode;
};

type ButtonAsButton = CommonProps & React.ButtonHTMLAttributes<HTMLButtonElement> & { href?: undefined };
type ButtonAsLink = CommonProps & Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & { href: string };

export type ButtonProps = ButtonAsButton | ButtonAsLink;

const variantClasses: Record<ButtonVariant, string> = {
  primary: 'bg-[var(--public-blue)] text-white shadow-[0_8px_24px_rgba(52,121,197,0.28)] hover:bg-[var(--public-blue-strong)] border border-transparent',
  secondary: 'bg-white text-[var(--public-navy)] border border-[var(--public-line-strong)] hover:bg-[var(--public-surface-alt)]',
  ghost: 'bg-transparent text-[var(--public-navy)] border border-transparent hover:bg-[var(--public-blue-soft)]',
  danger: 'bg-[var(--public-danger)] text-white border border-transparent hover:bg-[#b91c1c]',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'min-h-11 px-3.5 text-sm rounded-[var(--public-radius-sm)]',
  md: 'min-h-11 px-5 text-sm rounded-[var(--public-radius-md)]',
  lg: 'min-h-12 px-6 text-base rounded-[var(--public-radius-md)]',
};

export function buttonClasses({ variant = 'primary', size = 'md', className = '', loading = false, disabled = false }: CommonProps & { disabled?: boolean }) {
  return [
    'inline-flex items-center justify-center gap-2 font-semibold transition-[background-color,color,border-color,box-shadow,transform] duration-[var(--public-duration-fast)] ease-out focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--public-focus)] disabled:opacity-55 disabled:pointer-events-none',
    variantClasses[variant],
    sizeClasses[size],
    loading ? 'cursor-progress' : '',
    disabled ? 'opacity-55 pointer-events-none' : '',
    className,
  ].filter(Boolean).join(' ');
}

export const Button = React.forwardRef<HTMLButtonElement | HTMLAnchorElement, ButtonProps>(function Button(props, ref) {
  const { variant = 'primary', size = 'md', loading = false, iconLeft, iconRight, className = '', children, ...rest } = props as ButtonProps & { href?: string };
  const disabled = 'disabled' in props ? !!props.disabled : false;
  const cls = buttonClasses({ variant, size, loading, disabled, className });
  const content = (
    <>
      {loading ? <span className="h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-current/30 border-t-current motion-reduce:animate-none" aria-hidden="true" /> : iconLeft}
      <span className="inline-flex min-w-0 items-center gap-2">{children}</span>
      {!loading ? iconRight : null}
    </>
  );

  if ('href' in props && props.href) {
    const { href, ...anchorProps } = rest as Omit<ButtonAsLink, keyof CommonProps>;
    return <Link ref={ref as React.Ref<HTMLAnchorElement>} href={href} className={cls} aria-busy={loading || undefined} {...anchorProps}>{content}</Link>;
  }

  const buttonProps = rest as Omit<ButtonAsButton, keyof CommonProps>;
  return <button ref={ref as React.Ref<HTMLButtonElement>} type={buttonProps.type ?? 'button'} className={cls} disabled={disabled || loading} aria-busy={loading || undefined} {...buttonProps}>{content}</button>;
});