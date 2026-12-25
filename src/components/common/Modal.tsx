'use client';

import React, { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl';
  panelClassName?: string;
  contentClassName?: string;
  position?: 'center' | 'bottom';
  closeButtonClassName?: string;
}

const openModalStack: string[] = [];
let previousBodyOverflow = '';

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  maxWidth = '2xl',
  panelClassName = '',
  contentClassName = '',
  position = 'center',
  closeButtonClassName = '',
}) => {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!isOpen) return;
    if (openModalStack.length === 0) {
      previousBodyOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
    }
    openModalStack.push(titleId);
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && openModalStack[openModalStack.length - 1] === titleId) onCloseRef.current();
    };
    window.addEventListener('keydown', handleKeyDown);
    const firstField = panelRef.current?.querySelector<HTMLElement>('textarea, input:not([type="hidden"]), select');
    (firstField || panelRef.current)?.focus();
    return () => {
      const index = openModalStack.indexOf(titleId);
      if (index >= 0) openModalStack.splice(index, 1);
      if (openModalStack.length === 0) document.body.style.overflow = previousBodyOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, titleId]);

  if (!isOpen) return null;

  const widthClasses = {
    sm: 'max-w-sm',
    md: 'max-w-md',
    lg: 'max-w-lg',
    xl: 'max-w-xl',
    '2xl': 'max-w-2xl',
    '3xl': 'max-w-3xl',
    '4xl': 'max-w-4xl',
  }[maxWidth];

  return (
    <div className="fixed inset-0 z-[70] overflow-y-auto">
      <div
        className="fixed inset-0 bg-[#082033]/55 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className={['flex min-h-full justify-center p-3 sm:p-6', position === 'bottom' ? 'items-end sm:items-center' : 'items-end sm:items-center'].join(' ')}>
        <div
          ref={panelRef}
          tabIndex={-1}
          className={['relative w-full overflow-hidden border border-[#d7e4ee] bg-white text-left shadow-[0_24px_70px_rgba(9,45,67,0.22)] outline-none', widthClasses, position === 'bottom' ? 'rounded-t-2xl rounded-b-none sm:rounded-2xl' : 'rounded-2xl', panelClassName].filter(Boolean).join(' ')}
          onClick={(e) => e.stopPropagation()}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
        >
          <div className="flex items-start justify-between gap-4 border-b border-[#dce8f1] bg-[#f8fbfe] px-5 py-4 sm:px-6">
            <div className="min-w-0">
              <h3 id={titleId} className="font-[family-name:var(--font-display)] text-lg font-bold tracking-tight text-[var(--public-navy,#0b2238)]">
                {title}
              </h3>
              {subtitle && <p className="mt-1 text-sm text-[var(--public-muted,#557086)]">{subtitle}</p>}
            </div>
            <button
              type="button"
              onClick={onClose}
              className={['inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#d3e1ec] text-[#557086] transition-colors hover:bg-white hover:text-[var(--public-navy,#0b2238)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--public-focus)]', closeButtonClassName].filter(Boolean).join(' ')}
              aria-label="Tutup dialog"
            >
              <X size={20} aria-hidden="true" />
            </button>
          </div>

          <div className={['max-h-[78vh] overflow-y-auto px-5 py-5 sm:px-6', contentClassName].filter(Boolean).join(' ')}>{children}</div>
        </div>
      </div>
    </div>
  );
};
