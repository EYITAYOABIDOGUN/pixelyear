import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { EntrySheet } from '../components/entries/EntrySheet';
import { CalendarMonth } from '../components/grid/CalendarMonth';
import { LogLegend } from '../components/grid/LogLegend';
import { WeekStrip } from '../components/grid/WeekStrip';
import { YearGrid, YearGridSkeleton } from '../components/grid/YearGrid';
import { LogChip } from '../components/logs/LogIcon';
import { Button, IconButton } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { Icon } from '../components/ui/Icon';
import { Segmented } from '../components/ui/Segmented';
import { updateSettings } from '../db/settings.repo';
import { useActiveLogs } from '../hooks/useLogs';
import { useEntriesRange } from '../hooks/useEntriesRange';
import { useSettings } from '../hooks/useSettings';
import { useSwipe } from '../hooks/useSwipe';
import { useYearEntries } from '../hooks/useYearEntries';
import type { GridLayout } from '../types/models';
import { addDaysToKey, daysInYear, monthShort, startOfWeekKey, todayKey } from '../utils/dates';
import { readLastLogId, rememberLastLog } from '../utils/lastLog';

const layoutOptions: Array<{ value: GridLayout; label: string }> = [
  { value: 'pixels', label: 'Pixels' },
  { value: 'calendar', label: 'Month' },
  { value: 'week', label: 'Week' },
];

export function HomePage() {
  const settings = useSettings();
  const logs = useActiveLogs();
  const navigate = useNavigate();
  const today = todayKey();
  const now = new Date();

  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const [weekAnchor, setWeekAnchor] = useState(today);
  const [selectedId, setSelectedId] = useState<string | null>(() => readLastLogId());
  const [sheetDate, setSheetDate] = useState<string | null>(null);
  const [quickMode, setQuickMode] = useState(false);

  const activeLog = useMemo(() => {
    if (!logs || logs.length === 0) return undefined;
    return (
      logs.find((log) => log.id === selectedId) ??
      logs.find((log) => log.id === settings?.defaultLogId) ??
      logs[0]
    );
  }, [logs, selectedId, settings?.defaultLogId]);

  const entries = useYearEntries(activeLog?.id, year);
  const weekStartsOn = settings?.weekStartsOn ?? 1;
  const weekStart = startOfWeekKey(weekAnchor, weekStartsOn);
  const weekEntries = useEntriesRange(activeLog?.id, weekStart, addDaysToKey(weekStart, 6));
  const layout = settings?.gridLayout ?? 'pixels';
  const sheetEntries = layout === 'week' ? weekEntries : entries;

  useEffect(() => {
    if (activeLog) rememberLastLog(activeLog.id);
  }, [activeLog]);

  const currentYear = now.getFullYear();
  const loading = !logs || (activeLog !== undefined && !sheetEntries);
  const logged = entries?.size ?? 0;
  const coverage = Math.round((logged / daysInYear(year)) * 100);

  function goToday() {
    const current = new Date();
    setYear(current.getFullYear());
    setMonth(current.getMonth());
    setWeekAnchor(todayKey());
  }

  function changeYear(delta: number) {
    setYear((value) => Math.min(currentYear, Math.max(1900, value + delta)));
  }

  function changeMonth(delta: number) {
    const next = new Date(year, month + delta, 1);
    setYear(next.getFullYear());
    setMonth(next.getMonth());
  }

  function changeWeek(delta: number) {
    const next = addDaysToKey(weekAnchor, delta * 7);
    setWeekAnchor(next);
    setYear(Number(next.slice(0, 4)));
  }

  function openSheet(dateKey: string, quick = false) {
    setQuickMode(quick);
    setSheetDate(dateKey);
  }

  const swipe = useSwipe({
    enabled: layout !== 'pixels' || year < currentYear,
    onSwipeLeft: () => {
      if (layout === 'pixels') changeYear(1);
      else if (layout === 'calendar') changeMonth(1);
      else changeWeek(1);
    },
    onSwipeRight: () => {
      if (layout === 'pixels') changeYear(-1);
      else if (layout === 'calendar') changeMonth(-1);
      else changeWeek(-1);
    },
  });

  return (
    <div>
      <header className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-extrabold uppercase tracking-[0.26em] text-muted">PixelYear</p>
          <div className="mt-1 flex items-center gap-0.5">
            <IconButton label="Previous year" onClick={() => changeYear(-1)} className="-ml-2.5">
              <Icon name="chevronLeft" />
            </IconButton>
            <h1 className="min-w-[4.5rem] text-center text-3xl font-extrabold tabular-nums tracking-tight" aria-live="polite">
              {year}
            </h1>
            <IconButton label="Next year" onClick={() => changeYear(1)} disabled={year >= currentYear}>
              <Icon name="chevronRight" />
            </IconButton>
          </div>
        </div>
        <div className="mt-1 flex items-center gap-1">
          <Link
            to="/search"
            aria-label="Search and filter entries"
            className="inline-flex h-11 w-11 items-center justify-center rounded-2xl text-muted transition hover:bg-raised hover:text-ink"
          >
            <Icon name="search" />
          </Link>
          <button
            type="button"
            onClick={goToday}
            className="inline-flex min-h-11 items-center gap-2 rounded-2xl bg-raised px-3 text-xs font-bold text-muted transition hover:text-ink"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" />
            Today · {now.getDate()} {monthShort(now.getMonth())}
          </button>
        </div>
      </header>

      {logs && logs.length === 0 && (
        <div className="mt-8">
          <EmptyState
            icon="grid"
            title="Your year starts with one log"
            description="Add 'Rate my day' and every square you tap becomes a small record of the year."
          >
            <Button fullWidth onClick={() => navigate('/logs')}>
              Set up my first log
            </Button>
          </EmptyState>
        </div>
      )}

      {logs && logs.length > 0 && (
        <>
          <div className="-mx-4 mt-4 overflow-x-auto px-4 no-scrollbar">
            <div className="flex gap-2 pb-1">
              {logs.map((log) => (
                <LogChip key={log.id} log={log} active={log.id === activeLog?.id} onClick={() => setSelectedId(log.id)} />
              ))}
              <Link
                to="/logs"
                className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-2xl border border-dashed border-line px-3 text-xs font-bold text-muted transition hover:text-ink"
              >
                <Icon name="plus" size={14} />
                Logs
              </Link>
            </div>
          </div>

          <section
            {...swipe}
            className="mt-4 touch-pan-y rounded-3xl bg-surface p-3 shadow-soft ring-1 ring-line/60 sm:p-4"
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 px-1">
              <Segmented
                label="Grid layout"
                options={layoutOptions}
                value={layout}
                onChange={(value) => void updateSettings({ gridLayout: value })}
              />
              <span className="text-[11px] font-semibold text-muted">
                {entries ? `${logged} / ${daysInYear(year)} days · ${coverage}%` : 'Loading…'}
              </span>
            </div>

            {loading && <YearGridSkeleton />}

            {!loading && activeLog && entries && layout === 'pixels' && (
              <YearGrid log={activeLog} year={year} entries={entries} today={today} onPick={(key) => openSheet(key)} />
            )}

            {!loading && activeLog && entries && layout === 'calendar' && (
              <CalendarMonth
                log={activeLog}
                year={year}
                monthIndex={month}
                weekStartsOn={settings?.weekStartsOn ?? 1}
                entries={entries}
                today={today}
                onPick={(key) => openSheet(key)}
                onChangeMonth={changeMonth}
              />
            )}

            {!loading && activeLog && entries && layout === 'week' && weekEntries && (
              <WeekStrip
                log={activeLog}
                anchor={weekAnchor}
                weekStartsOn={weekStartsOn}
                entries={weekEntries}
                onPick={(key) => openSheet(key)}
                onChangeWeek={changeWeek}
              />
            )}

            {activeLog && (
              <div className="mt-3 border-t border-line/60 px-1 pt-3">
                <LogLegend log={activeLog} />
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[11px] text-muted">Tap any square to log or edit that day. Swipe to move.</p>
                  <button
                    type="button"
                    onClick={() => openSheet(addDaysToKey(today, -1))}
                    className="inline-flex min-h-9 items-center gap-1 rounded-xl px-2 text-[11px] font-bold text-muted transition hover:bg-raised hover:text-ink"
                  >
                    <Icon name="undo" size={13} />
                    Backfill yesterday
                  </button>
                </div>
              </div>
            )}
          </section>
        </>
      )}

      {activeLog && (
        <button
          type="button"
          onClick={() => openSheet(today, true)}
          aria-label={`Quick log ${activeLog.name} for today`}
          className="fixed bottom-[calc(env(safe-area-inset-bottom)_+_5.25rem)] right-4 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-accent text-accent-ink shadow-lift transition active:scale-95 sm:right-[max(1.5rem,calc(50%_-_24rem))]"
        >
          <Icon name="plus" size={26} />
        </button>
      )}

      {activeLog && sheetDate && (
        <EntrySheet
          key={`${activeLog.id}-${sheetDate}`}
          log={activeLog}
          dateKey={sheetDate}
          entry={sheetEntries?.get(sheetDate)}
          quick={quickMode}
          onClose={() => setSheetDate(null)}
        />
      )}
    </div>
  );
}
