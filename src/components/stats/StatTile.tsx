import type { ReactNode } from 'react';
import { cn } from '../../utils/cn';

interface StatTileProps {
  label: string;
  value: string;
  hint?: string;
  icon?: ReactNode;
  tone?: 'default' | 'accent' | 'good';
  className?: string;
}

export function StatTile({ label, value, hint, icon, tone = 'default', className }: StatTileProps) {
  return (
    <div
      className={cn(
        'rounded-2xl p-3 ring-1 ring-line/60',
        tone === 'default' && 'bg-surface',
        tone === 'accent' && 'bg-accent/10',
        tone === 'good' && 'bg-good/10',
        className,
      )}
    >
      <div className="flex items-center gap-1.5 text-muted">
        {icon}
        <p className="text-[10px] font-extrabold uppercase leading-tight tracking-wide">{label}</p>
      </div>
      <p className={cn('mt-1 text-xl font-extrabold tabular-nums', tone === 'accent' && 'text-accent', tone === 'good' && 'text-good')}>
        {value}
      </p>
      {hint && <p className="mt-0.5 text-[10px] font-semibold leading-tight text-muted">{hint}</p>}
    </div>
  );
}
