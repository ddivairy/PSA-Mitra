import React from 'react';
import { Check } from 'lucide-react';

export type StepItem = { label: string; description?: string };

type StepperProps = {
  steps: StepItem[];
  current: number;
  className?: string;
};

export function Stepper({ steps, current, className = '' }: StepperProps) {
  return (
    <ol aria-label="Langkah" className={['grid gap-3 sm:grid-cols-3', className].filter(Boolean).join(' ')}>
      {steps.map((step, index) => {
        const state = index < current ? 'complete' : index === current ? 'current' : 'upcoming';
        return (
          <li key={step.label} className="flex items-start gap-3 rounded-[var(--public-radius-md)] border border-[var(--public-line)] bg-white p-4" aria-current={state === 'current' ? 'step' : undefined}>
            <span className={['mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold', state === 'complete' ? 'bg-[var(--public-blue)] text-white' : state === 'current' ? 'bg-[var(--public-blue-soft)] text-[var(--public-blue-strong)] ring-1 ring-[var(--public-blue)]' : 'bg-slate-100 text-slate-500'].join(' ')}>
              {state === 'complete' ? <Check size={16} aria-hidden="true" /> : index + 1}
            </span>
            <div>
              <p className={['text-sm font-semibold', state === 'upcoming' ? 'text-slate-500' : 'text-[var(--public-navy)]'].join(' ')}>{step.label}</p>
              {step.description ? <p className="mt-0.5 text-xs leading-relaxed text-[var(--public-muted)]">{step.description}</p> : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}