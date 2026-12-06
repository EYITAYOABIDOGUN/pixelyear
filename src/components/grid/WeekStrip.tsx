import type { Entry, Log } from '../../types/models';
import { cn } from '../../utils/cn';
import { addDaysToKey, dayKey, formatMediumDate, parseKey, startOfWeekKey, todayKey, weekdayLabels } from '../../utils/dates';
import { entryColor, entrySummary } from '../../utils/entryColor';
import { readableInk } from '../../utils/palette';
import { IconButton } from '../ui/Button';
import { Icon } from '../ui/Icon';

interface WeekStripProps {
  log: Log;
  anchor: string;
  weekStartsOn: 0 | 1;
  entries: Map<string, Entry>;
  onPick: (dateKey: string) => void;
  onChangeWeek: (delta: number) => void;
}

export function WeekStrip({ log, anchor, weekStartsOn, entries, onPick, onChangeWeek }: WeekStripProps) {
  const start = startOfWeekKey(anchor, weekStartsOn);
  const today = todayKey();
  const days = Array.from({ length: 7 }, (_, index) => addDaysToKey(start, index));
  const labels = weekdayLabels(weekStartsOn);
  const startDate = parseKey(start);
  const endDate = parseKey(addDaysToKey(start, 6));
  const atCurrentWeek = start > today || days.includes(today);

  const title =
    startDate.getMonth() === endDate.getMonth()
      ? `${startDate.getDate()}–${endDate.getDate()} ${formatMediumDate(start).split(' ').slice(1).join(' ')}`
      : `${formatMediumDate(start)} – ${formatMediumDate(addDaysToKey(start, 6))}`;

  return (
    <div className="mx-auto w-full max-w-xl">
      <div className="mb-3 flex items-center justify-between">
        <IconButton label="Previous week" onClick={() => onChangeWeek(-1)}>
          <Icon name="chevronLeft" />
        </IconButton>
        <div className="text-center">
          <h3 className="text-base font-extrabold">{title}</h3>
          <p className="text-[11px] text-muted">Tap a day to log or backfill</p>
        </div>
        <IconButton label="Next week" onClick={() => onChangeWeek(1)} disabled={atCurrentWeek}>
          <Icon name="chevronRight" />
        </IconButton>
      </div>

      <div className="grid grid-cols-7 gap-1.5">
        {labels.map((label) => (
          <span key={label} className="text-center text-[10px] font-extrabold uppercase tracking-wide text-muted">
            {label}
          </span>
        ))}
        {days.map((key, index) => {
          const entry = entries.get(key);
          const color = entryColor(log, entry);
          const future = key > today;
          const day = parseKey(key).getDate();
          return (
            <button
              key={key}
              type="button"
              disabled={future}
              onClick={() => onPick(key)}
              title={entry ? entrySummary(log, entry) : 'Empty'}
              aria-label={`${formatMediumDate(key)}${entry ? `, ${entrySummary(log, entry)}` : ', empty'}`}
              className={cn(
                'flex min-h-[72px] flex-col items-center justify-center gap-1 rounded-2xl px-1 py-2 text-center transition',
                color ? 'hover:brightness-95' : 'bg-raised text-muted hover:bg-line/60 hover:text-ink',
                future && 'cursor-default bg-transparent text-muted/40 hover:bg-transparent',
                key === today && 'ring-2 ring-accent ring-offset-2 ring-offset-surface',
                !future && 'active:scale-95',
              )}
              style={color ? { backgroundColor: color, color: readableInk(color) } : undefined}
            >
              <span className="text-[10px] font-bold uppercase opacity-80">{labels[index]}</span>
              <span className="text-lg font-extrabold tabular-nums">{day}</span>
              {entry && <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />}
            </button>
          );
        })}
      </div>

      <p className="mt-3 text-center text-[11px] text-muted">
        {formatMediumDate(dayKey(startDate.getFullYear(), startDate.getMonth(), startDate.getDate()))} · {log.name}
      </p>
    </div>
  );
}
