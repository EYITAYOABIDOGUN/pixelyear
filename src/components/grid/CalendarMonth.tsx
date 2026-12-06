import { useRef, useState, type KeyboardEvent } from 'react';
import type { Entry, Log, WeekStartsOn } from '../../types/models';
import { cn } from '../../utils/cn';
import { dayKey, daysInMonth, monthName, weekdayColumn, weekdayLabels } from '../../utils/dates';
import { entryColor, entrySummary } from '../../utils/entryColor';
import { readableInk } from '../../utils/palette';
import { IconButton } from '../ui/Button';
import { Icon } from '../ui/Icon';

interface CalendarMonthProps {
  log: Log;
  year: number;
  monthIndex: number;
  weekStartsOn: WeekStartsOn;
  entries: Map<string, Entry>;
  today: string;
  onPick: (dateKey: string) => void;
  onChangeMonth: (delta: number) => void;
}

const ARROW_DELTAS: Record<string, number> = {
  ArrowLeft: -1,
  ArrowRight: 1,
  ArrowUp: -7,
  ArrowDown: 7,
};

export function CalendarMonth({
  log,
  year,
  monthIndex,
  weekStartsOn,
  entries,
  today,
  onPick,
  onChangeMonth,
}: CalendarMonthProps) {
  const gridRef = useRef<HTMLDivElement>(null);
  const totalDays = daysInMonth(year, monthIndex);
  const leading = weekdayColumn(new Date(year, monthIndex, 1, 12).getDay(), weekStartsOn);
  const trailing = (7 - ((leading + totalDays) % 7)) % 7;
  const prefix = dayKey(year, monthIndex, 1).slice(0, 7);
  const firstKey = dayKey(year, monthIndex, 1);
  const [focusKey, setFocusKey] = useState(() => (today.startsWith(prefix) ? today : firstKey));
  const activeKey = focusKey.startsWith(prefix) && focusKey <= today ? focusKey : firstKey;

  const now = new Date();
  const atCurrentMonth =
    year > now.getFullYear() || (year === now.getFullYear() && monthIndex >= now.getMonth());
  const atEarliest = year <= 1900 && monthIndex === 0;

  function moveFocus(event: KeyboardEvent<HTMLButtonElement>, day: number) {
    const delta = ARROW_DELTAS[event.key];
    if (!delta) return;
    event.preventDefault();
    const nextDay = day + delta;
    if (nextDay < 1 || nextDay > totalDays) return;
    const nextKey = dayKey(year, monthIndex, nextDay);
    if (nextKey > today) return;
    setFocusKey(nextKey);
    gridRef.current?.querySelector<HTMLButtonElement>(`[data-day="${nextKey}"]`)?.focus();
  }

  return (
    <div className="mx-auto w-full max-w-md">
      <div className="mb-3 flex items-center justify-between">
        <IconButton label="Previous month" onClick={() => onChangeMonth(-1)} disabled={atEarliest}>
          <Icon name="chevronLeft" />
        </IconButton>
        <h3 className="text-base font-extrabold">
          {monthName(monthIndex)} <span className="text-muted">{year}</span>
        </h3>
        <IconButton label="Next month" onClick={() => onChangeMonth(1)} disabled={atCurrentMonth}>
          <Icon name="chevronRight" />
        </IconButton>
      </div>

      <div className="grid grid-cols-7 gap-1.5 pb-1.5 text-center text-[10px] font-extrabold uppercase tracking-wide text-muted">
        {weekdayLabels(weekStartsOn).map((label) => (
          <span key={label}>{label}</span>
        ))}
      </div>

      <p id="month-grid-help" className="sr-only">
        Use the arrow keys to move between days and press Enter to open a day.
      </p>

      <div ref={gridRef} className="grid grid-cols-7 gap-1.5" role="group" aria-describedby="month-grid-help" aria-label={monthName(monthIndex)}>
        {Array.from({ length: leading }, (_, index) => (
          <span key={`lead-${index}`} aria-hidden="true" />
        ))}
        {Array.from({ length: totalDays }, (_, index) => index + 1).map((day) => {
          const key = dayKey(year, monthIndex, day);
          const future = key > today;
          const entry = entries.get(key);
          const color = entryColor(log, entry);
          const summary = entry ? entrySummary(log, entry) : '';
          const label = `${monthName(monthIndex)} ${day}${summary ? `, ${summary}` : ', empty'}`;

          return (
            <button
              key={key}
              type="button"
              data-day={key}
              tabIndex={activeKey === key ? 0 : -1}
              disabled={future}
              onClick={() => onPick(key)}
              onFocus={() => setFocusKey(key)}
              onKeyDown={(event) => moveFocus(event, day)}
              title={`${label}${future ? ' (future)' : ''}`}
              aria-label={label}
              className={cn(
                'flex aspect-square min-h-11 items-center justify-center rounded-xl text-sm font-bold tabular-nums transition-[transform,background-color,box-shadow] duration-150',
                color ? 'hover:brightness-95' : 'bg-raised text-muted hover:bg-line/60 hover:text-ink',
                future && 'cursor-default bg-transparent text-muted/40 hover:bg-transparent',
                key === today && 'ring-2 ring-accent ring-offset-2 ring-offset-surface',
                !future && 'active:scale-95',
              )}
              style={color ? { backgroundColor: color, color: readableInk(color) } : undefined}
            >
              {day}
            </button>
          );
        })}
        {Array.from({ length: trailing }, (_, index) => (
          <span key={`trail-${index}`} aria-hidden="true" />
        ))}
      </div>
    </div>
  );
}
