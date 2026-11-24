import React from 'react';
import { Check } from 'lucide-react';

export type StepItem = { label: string; description?: string };

type StepperProps = {
  steps: StepItem[];
  current: number;
  className?: string;
  onStepChange?: (index: number) => void;
  getStepLabel?: (index: number, step: StepItem) => string;
};

export function Stepper({ steps, current, className = '', onStepChange, getStepLabel }: StepperProps) {
  const interactive = typeof onStepChange === 'function';
  return (
    <ol aria-label="Langkah" className={['grid gap-3 sm:grid-cols-2 xl:grid-cols-4', className].filter(Boolean).join(' ')}>
      {steps.map((step, index) => {
        const state = index < current ? 'complete' : index === current ? 'current' : 'upcoming';
        const content = (
          <>
            <span className={['mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold transition-colors', state === 'complete' ? 'bg-[var(--public-blue)] text-white' : state === 'current' ? 'bg-[var(--public-blue-soft)] text-[var(--public-blue-strong)] ring-1 ring-[var(--public-blue)]' : 'bg-slate-100 text-slate-500'].join(' ')}>
              {state === 'complete' ? <Check size={16} aria-hidden="true" /> : index + 1}
            </span>
            <span className="min-w-0">
              <span className={['block text-sm font-semibold', state === 'upcoming' ? 'text-slate-500' : 'text-[var(--public-navy)]'].join(' ')}>{step.label}</span>
              {step.description ? <span className="mt-0.5 block text-xs leading-relaxed text-[var(--public-muted)]">{step.description}</span> : null}
            </span>
          </>
        );
        const itemClass = ['flex min-h-11 w-full items-start gap-3 rounded-[var(--public-radius-md)] border border-[var(--public-line)] bg-white p-4 text-left transition-[border-color,box-shadow,background-color] duration-[var(--public-duration-fast)] motion-reduce:transition-none', state === 'current' ? 'border-[rgba(42,125,193,0.35)] bg-[var(--public-surface-alt)] shadow-[var(--public-shadow-soft)]' : ''].join(' ');
        return (
          <li key={step.label} aria-current={state === 'current' ? 'step' : undefined}>
            {interactive ? (
              <button
                type="button"
                onClick={() => onStepChange(index)}
                aria-label={getStepLabel ? getStepLabel(index, step) : `Lihat detail langkah ${index + 1}: ${step.label}`}
                aria-pressed={state === 'current'}
                className={[itemClass, 'cursor-pointer hover:border-[rgba(42,125,193,0.3)] hover:bg-[var(--public-surface-alt)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--public-focus)]'].join(' ')}
              >
                {content}
              </button>
            ) : (
              <div className={itemClass}>{content}</div>
            )}
          </li>
        );
      })}
    </ol>
  );
}