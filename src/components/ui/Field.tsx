import type { ReactNode } from 'react';

interface FieldProps {
  label: string;
  hint?: string;
  htmlFor?: string;
  children: ReactNode;
  className?: string;
}

export function Field({ label, hint, htmlFor, children, className }: FieldProps) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="mb-1.5 block text-[11px] font-extrabold uppercase tracking-wide text-muted">
        {label}
      </label>
      {children}
      {hint && <p className="mt-1.5 text-[11px] leading-relaxed text-muted">{hint}</p>}
    </div>
  );
}

export const inputClass =
  'h-12 w-full rounded-2xl bg-raised px-3.5 text-base font-semibold text-ink outline-none ring-accent placeholder:text-muted/70 focus:ring-2';

export const textareaClass =
  'w-full resize-none rounded-2xl bg-raised px-3.5 py-3 text-sm leading-relaxed text-ink outline-none ring-accent placeholder:text-muted/70 focus:ring-2';
