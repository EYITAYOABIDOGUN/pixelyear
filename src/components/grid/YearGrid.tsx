import { Fragment, useRef, useState, type KeyboardEvent } from 'react';
import type { Entry, Log } from '../../types/models';
import { cn } from '../../utils/cn';
import { dayKey, daysInMonth, monthName, monthShort } from '../../utils/dates';
import { entryColor, entrySummary } from '../../utils/entryColor';

interface YearGridProps {
  log: Log;
  year: number;
  entries: Map<string, Entry>;
  today: string;
  onPick: (dateKey: string) => void;
}

const ROW_STEP = 5;

const ARROW_DELTAS: Record<string, [month: number, day: number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

export function YearGrid({ log, year, entries, today, onPick }: YearGridProps) {
  const gridRef = useRef<HTMLDivElement>(null);
  const firstKey = dayKey(year, 0, 1);
  const [focusKey, setFocusKey] = useState(() => (today.startsWith(`${year}-`) ? today : firstKey));
  const activeKey = focusKey.startsWith(`${year}-`) && focusKey <= today ? focusKey : firstKey;

  function moveFocus(event: KeyboardEvent<HTMLButtonElement>, month: number, day: number) {
    const delta = ARROW_DELTAS[event.key];
    if (!delta) return;
    event.preventDefault();
    const nextMonth = month + delta[0];
    const nextDay = day + delta[1];
    if (nextMonth < 0 || nextMonth > 11) return;
    if (nextDay < 1 || nextDay > daysInMonth(year, nextMonth)) return;
    const nextKey = dayKey(year, nextMonth, nextDay);
    if (nextKey > today) return;
    setFocusKey(nextKey);
    gridRef.current?.querySelector<HTMLButtonElement>(`[data-day="${nextKey}"]`)?.focus();
  }

  return (
    <div className="select-none" role="group" aria-label={`${year} day grid for ${log.name}`} aria-describedby="year-grid-help">
      <p id="year-grid-help" className="sr-only">
        Use the arrow keys to move between days and press Enter to open a day.
      </p>
      <div
        ref={gridRef}
        className="grid items-center gap-[3px]"
        style={{ gridTemplateColumns: '1.1rem repeat(12, minmax(0, 1fr))' }}
      >
        <span aria-hidden="true" />
        {Array.from({ length: 12 }, (_, month) => (
          <span
            key={`head-${month}`}
            aria-hidden="true"
            title={monthName(month)}
            className="pb-0.5 text-center text-[9px] font-extrabold uppercase tracking-wide text-muted"
          >
            {monthShort(month)}
          </span>
        ))}

        {Array.from({ length: 31 }, (_, index) => index + 1).map((day) => (
          <Fragment key={`row-${day}`}>
            <span
              aria-hidden="true"
              className={cn(
                'pr-1 text-right text-[9px] tabular-nums leading-none',
                day === 1 || day % ROW_STEP === 0 ? 'text-muted' : 'text-transparent',
              )}
            >
              {day}
            </span>
            {Array.from({ length: 12 }, (_, month) => {
              const key = dayKey(year, month, day);
              const valid = day <= daysInMonth(year, month);
              const future = key > today;

              if (!valid) {
                return <span key={key} aria-hidden="true" className="aspect-square rounded-[5px] bg-line/20" />;
              }

              const entry = entries.get(key);
              const color = entryColor(log, entry);
              const summary = entry ? entrySummary(log, entry) : '';
              const label = `${monthName(month)} ${day}${summary ? `, ${summary}` : ', empty'}`;

              return (
                <button
                  key={key}
                  type="button"
                  data-day={key}
                  tabIndex={activeKey === key ? 0 : -1}
                  disabled={future}
                  onClick={() => onPick(key)}
                  onFocus={() => setFocusKey(key)}
                  onKeyDown={(event) => moveFocus(event, month, day)}
                  title={`${label}${future ? ' (future)' : ''}`}
                  aria-label={label}
                  className={cn(
                    'aspect-square rounded-[5px] transition-[transform,background-color,box-shadow] duration-150',
                    color ? 'hover:brightness-95' : 'bg-raised hover:bg-line/70',
                    future && 'cursor-default bg-transparent ring-1 ring-inset ring-line/40 hover:bg-transparent',
                    key === today && 'ring-2 ring-accent ring-offset-1 ring-offset-surface',
                    !future && 'active:scale-90',
                  )}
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

export function YearGridSkeleton() {
  return (
    <div
      className="grid animate-pulse gap-[3px]"
      style={{ gridTemplateColumns: '1.1rem repeat(12, minmax(0, 1fr))' }}
      aria-hidden="true"
    >
      {Array.from({ length: 31 }, (_, row) => (
        <Fragment key={row}>
          <span />
          {Array.from({ length: 12 }, (_, column) => (
            <span key={column} className="aspect-square rounded-[5px] bg-raised" />
          ))}
        </Fragment>
      ))}
    </div>
  );
}
