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
}

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  maxWidth = '2xl',
}) => {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
      panelRef.current?.focus();
    }
    return () => {
      document.body.style.overflow = 'unset';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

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

      <div className="flex min-h-full items-end justify-center p-3 sm:items-center sm:p-6">
        <div
          ref={panelRef}
          tabIndex={-1}
          className={`relative w-full ${widthClasses} overflow-hidden rounded-2xl border border-[#d7e4ee] bg-white text-left shadow-[0_24px_70px_rgba(9,45,67,0.22)] outline-none`}
          onClick={(e) => e.stopPropagation()}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
        >
          <div className="flex items-start justify-between gap-4 border-b border-[#dce8f1] bg-[#f8fbfe] px-5 py-4 sm:px-6">
            <div className="min-w-0">
              <h3 id={titleId} className="font-[family-name:var(--font-display)] text-lg font-bold tracking-tight text-[var(--public-navy)]">
                {title}
              </h3>
              {subtitle && <p className="mt-1 text-sm text-[#557086]">{subtitle}</p>}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#d3e1ec] text-[#557086] transition-colors hover:bg-white hover:text-[var(--public-navy)]"
              aria-label="Tutup dialog"
            >
              <X size={20} aria-hidden="true" />
            </button>
          </div>

          <div className="max-h-[78vh] overflow-y-auto px-5 py-5 sm:px-6">{children}</div>
        </div>
      </div>
    </div>
  );
};
