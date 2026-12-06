import type { ReactNode } from 'react';
import type { IconName } from '../../types/icons';
import { Icon } from './Icon';

interface EmptyStateProps {
  icon?: IconName;
  title: string;
  description: string;
  children?: ReactNode;
}

export function EmptyState({ icon = 'sparkle', title, description, children }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center rounded-3xl border border-dashed border-line bg-surface/60 px-6 py-10 text-center">
      <span className="mb-4 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-accent/10 text-accent">
        <Icon name={icon} size={24} />
      </span>
      <h2 className="text-lg font-extrabold">{title}</h2>
      <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-muted">{description}</p>
      {children && <div className="mt-5 flex w-full flex-col items-center gap-2">{children}</div>}
    </div>
  );
}
