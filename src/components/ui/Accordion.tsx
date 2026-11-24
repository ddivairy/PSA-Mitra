'use client';

import React, { createContext, useContext, useId, useState } from 'react';
import { ChevronDown } from 'lucide-react';

type AccordionCtx = { open: string | null; toggle: (id: string) => void };
const Ctx = createContext<AccordionCtx | null>(null);

export function Accordion({ children, className = '', defaultOpen }: { children: React.ReactNode; className?: string; defaultOpen?: string | null }) {
  const [open, setOpen] = useState<string | null>(defaultOpen ?? null);
  const toggle = (id: string) => setOpen((current) => (current === id ? null : id));
  return <Ctx.Provider value={{ open, toggle }}><div className={['divide-y divide-[var(--public-line)] rounded-[var(--public-radius-lg)] border border-[var(--public-line)] bg-white', className].join(' ')}>{children}</div></Ctx.Provider>;
}

type ItemProps = { id?: string; title: string; children: React.ReactNode; className?: string };
export function AccordionItem({ id, title, children, className = '' }: ItemProps) {
  const ctx = useContext(Ctx);
  const autoId = useId();
  if (!ctx) throw new Error('AccordionItem must be used inside Accordion');
  const itemId = id ?? autoId;
  const isOpen = ctx.open === itemId;
  const buttonId = `${itemId}-button`;
  const panelId = `${itemId}-panel`;
  return (
    <div className={className}>
      <h3>
        <button
          id={buttonId}
          type="button"
          aria-expanded={isOpen}
          aria-controls={panelId}
          onClick={() => ctx.toggle(itemId)}
          className="flex min-h-11 w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-[var(--public-navy)] hover:bg-[var(--public-surface-alt)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--public-focus)] sm:px-6 sm:py-5 sm:text-base"
        >
          <span>{title}</span>
          <ChevronDown size={18} aria-hidden="true" className={['shrink-0 text-[var(--public-muted)] transition-transform duration-[var(--public-duration-fast)] motion-reduce:transition-none', isOpen ? 'rotate-180' : ''].join(' ')} />
        </button>
      </h3>
      <div
        id={panelId}
        role="region"
        aria-labelledby={buttonId}
        aria-hidden={!isOpen}
        className="grid transition-[grid-template-rows,opacity] duration-[var(--public-duration-base)] ease-[var(--public-ease-out)] motion-reduce:transition-none"
        style={{ gridTemplateRows: isOpen ? '1fr' : '0fr', opacity: isOpen ? 1 : 0 }}
      >
        <div className="overflow-hidden">
          <div className={['px-5 pb-5 text-sm leading-relaxed text-[var(--public-muted)] transition-transform duration-[var(--public-duration-base)] ease-[var(--public-ease-out)] motion-reduce:transition-none sm:px-6', isOpen ? 'translate-y-0' : '-translate-y-1'].join(' ')}>
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}