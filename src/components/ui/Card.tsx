import type { ReactNode } from 'react';

interface CardProps {
  title?: string;
  description?: string;
  children: ReactNode;
  className?: string;
}

export function Card({ title, description, children, className }: CardProps) {
  return (
    <section className={`rounded-3xl bg-surface p-4 shadow-soft ring-1 ring-line/60 sm:p-5 ${className ?? ''}`}>
      {title && <h2 className="text-sm font-extrabold">{title}</h2>}
      {description && <p className="mt-1 text-xs leading-relaxed text-muted">{description}</p>}
      <div className={title ? 'mt-4' : ''}>{children}</div>
    </section>
  );
}
