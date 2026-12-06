import type { Log } from '../../types/models';
import { cn } from '../../utils/cn';
import { logColor } from '../../utils/entryColor';
import { withAlpha } from '../../utils/palette';
import { Icon } from '../ui/Icon';

type Size = 'sm' | 'md' | 'lg';

const tileSizes: Record<Size, string> = {
  sm: 'h-9 w-9 rounded-xl',
  md: 'h-11 w-11 rounded-2xl',
  lg: 'h-14 w-14 rounded-2xl',
};

const iconSizes: Record<Size, number> = { sm: 17, md: 20, lg: 25 };

interface LogIconProps {
  log: Pick<Log, 'icon' | 'levels' | 'type'>;
  size?: Size;
  className?: string;
}

export function LogIcon({ log, size = 'md', className }: LogIconProps) {
  const color = logColor(log);
  return (
    <span
      className={cn('inline-flex shrink-0 items-center justify-center', tileSizes[size], className)}
      style={{ backgroundColor: withAlpha(color, 0.16), color }}
      aria-hidden="true"
    >
      <Icon name={log.icon} size={iconSizes[size]} />
    </span>
  );
}

interface LogChipProps {
  log: Log;
  active: boolean;
  onClick: () => void;
}

export function LogChip({ log, active, onClick }: LogChipProps) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'inline-flex min-h-11 shrink-0 items-center gap-2 rounded-2xl border px-3 text-sm font-bold transition',
        active
          ? 'border-accent/40 bg-accent/10 text-ink'
          : 'border-line bg-surface text-muted hover:border-line hover:text-ink',
      )}
    >
      <span style={{ color: logColor(log) }}>
        <Icon name={log.icon} size={16} />
      </span>
      <span className="max-w-[9rem] truncate">{log.name}</span>
    </button>
  );
}
