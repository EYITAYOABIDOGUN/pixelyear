import { Fragment } from 'react';
import type { Entry, Log } from '../../types/models';
import { cn } from '../../utils/cn';
import { dayKey, daysInMonth, monthShort, todayKey } from '../../utils/dates';
import { entryColor } from '../../utils/entryColor';

interface MiniYearGridProps {
  log: Log;
  year: number;
  entries: Map<string, Entry>;
  className?: string;
  showMonths?: boolean;
}

/** Read-only year grid used on the review page and in small previews. */
export function MiniYearGrid({ log, year, entries, className, showMonths = true }: MiniYearGridProps) {
  const today = todayKey();
  return (
    <div className={cn('select-none', className)}>
      {showMonths && (
        <div className="mb-1 grid gap-[3px]" style={{ gridTemplateColumns: 'repeat(12, minmax(0, 1fr))' }}>
          {Array.from({ length: 12 }, (_, month) => (
            <span key={month} className="text-center text-[7px] font-extrabold uppercase text-muted">
              {monthShort(month).slice(0, 1)}
            </span>
          ))}
        </div>
      )}
      <div className="grid gap-[3px]" style={{ gridTemplateColumns: 'repeat(12, minmax(0, 1fr))' }}>
        {Array.from({ length: 31 }, (_, dayIndex) => dayIndex + 1).map((day) => (
          <Fragment key={day}>
            {Array.from({ length: 12 }, (_, month) => {
              const valid = day <= daysInMonth(year, month);
              const key = dayKey(year, month, day);
              if (!valid) return <span key={key} aria-hidden="true" />;
              const color = entryColor(log, entries.get(key));
              return (
                <span
                  key={key}
                  title={`${monthShort(month)} ${day}`}
                  className={cn('aspect-square rounded-[3px]', color ? '' : 'bg-line/25', key === today && 'ring-1 ring-accent')}
                  style={color ? { backgroundColor: color } : undefined}
                />
              );
            })}
          </Fragment>
        ))}
      </div>
    </div>
  );
}
