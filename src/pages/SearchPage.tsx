import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { EntrySheet } from '../components/entries/EntrySheet';
import { PageHeader } from '../components/layout/PageHeader';
import { LogIcon } from '../components/logs/LogIcon';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { Icon } from '../components/ui/Icon';
import { db } from '../db/db';
import type { Entry, Log } from '../types/models';
import { formatMediumDate } from '../utils/dates';
import { isDayKey } from '../utils/dates';
import { valueLabel } from '../utils/stats';

function searchText(log: Log, entry: Entry): string {
  const label = valueLabel(log, entry);
  return `${entry.note ?? ''} ${entry.tags.join(' ')} ${label} ${log.name}`.toLowerCase();
}

export function SearchPage() {
  const [params] = useSearchParams();
  const [logId, setLogId] = useState(() => params.get('log') ?? 'all');
  const [query, setQuery] = useState('');
  const [tag, setTag] = useState('all');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [sheet, setSheet] = useState<{ log: Log; entry: Entry } | null>(null);

  const logs = useLiveQuery(() => db.logs.orderBy('order').toArray(), []);
  const entries = useLiveQuery(async () => {
    if (from && to && isDayKey(from) && isDayKey(to)) {
      return db.entries.where('date').between(from < to ? from : to, from < to ? to : from, true, true).toArray();
    }
    if (from && isDayKey(from)) return db.entries.where('date').aboveOrEqual(from).toArray();
    if (to && isDayKey(to)) return db.entries.where('date').belowOrEqual(to).toArray();
    return db.entries.orderBy('date').reverse().toArray();
  }, [from, to]);

  const logMap = useMemo(() => new Map((logs ?? []).map((log) => [log.id, log])), [logs]);
  const tags = useMemo(() => {
    const all = new Set<string>();
    for (const entry of entries ?? []) entry.tags.forEach((item) => all.add(item));
    return Array.from(all).sort((a, b) => a.localeCompare(b));
  }, [entries]);

  const results = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return (entries ?? [])
      .filter((entry) => {
        const log = logMap.get(entry.logId);
        if (!log) return false;
        if (logId !== 'all' && entry.logId !== logId) return false;
        if (tag !== 'all' && !entry.tags.some((item) => item.toLowerCase() === tag.toLowerCase())) return false;
        if (needle && !searchText(log, entry).includes(needle)) return false;
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 250);
  }, [entries, logId, logMap, query, tag]);

  const hasFilters = logId !== 'all' || tag !== 'all' || query.trim() !== '' || from !== '' || to !== '';
  const invalidRange = Boolean(from && to && from > to);

  function clearFilters() {
    setLogId('all');
    setTag('all');
    setQuery('');
    setFrom('');
    setTo('');
  }

  return (
    <div>
      <PageHeader title="Find a day" subtitle="Search every log, note and tag." backTo="/" />

      <section className="rounded-3xl bg-surface p-4 shadow-soft ring-1 ring-line/60">
        <label className="block">
          <span className="mb-1.5 block text-[11px] font-extrabold uppercase tracking-wide text-muted">Keyword</span>
          <div className="relative">
            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted">
              <Icon name="search" size={17} />
            </span>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="A word from a note, tag or value"
              className="h-12 w-full rounded-2xl bg-raised pl-10 pr-3.5 text-base font-semibold text-ink outline-none ring-accent placeholder:text-muted/70 focus:ring-2"
            />
          </div>
        </label>

        <div className="mt-3 grid grid-cols-2 gap-3">
          <label className="block">
            <span className="mb-1.5 block text-[11px] font-extrabold uppercase tracking-wide text-muted">From</span>
            <input
              type="date"
              value={from}
              onChange={(event) => setFrom(event.target.value)}
              className="h-12 w-full rounded-2xl bg-raised px-3 text-sm font-semibold text-ink outline-none ring-accent focus:ring-2"
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-[11px] font-extrabold uppercase tracking-wide text-muted">To</span>
            <input
              type="date"
              value={to}
              onChange={(event) => setTo(event.target.value)}
              className="h-12 w-full rounded-2xl bg-raised px-3 text-sm font-semibold text-ink outline-none ring-accent focus:ring-2"
            />
          </label>
        </div>
        {invalidRange && <p className="mt-2 text-xs font-semibold text-bad">The start date is after the end date.</p>}

        <div className="mt-3">
          <p className="mb-1.5 text-[11px] font-extrabold uppercase tracking-wide text-muted">Log</p>
          <select
            value={logId}
            onChange={(event) => setLogId(event.target.value)}
            className="h-12 w-full rounded-2xl bg-raised px-3 text-sm font-bold text-ink outline-none ring-accent focus:ring-2"
          >
            <option value="all">All logs</option>
            {(logs ?? []).map((log) => (
              <option key={log.id} value={log.id}>
                {log.name}
                {log.archived ? ' (archived)' : ''}
              </option>
            ))}
          </select>
        </div>

        {tags.length > 0 && (
          <div className="mt-3">
            <p className="mb-1.5 text-[11px] font-extrabold uppercase tracking-wide text-muted">Tag</p>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setTag('all')}
                aria-pressed={tag === 'all'}
                className="min-h-8 rounded-xl px-2.5 text-xs font-bold text-muted ring-1 ring-line transition hover:text-ink aria-pressed:bg-accent/10 aria-pressed:text-accent"
              >
                All
              </button>
              {tags.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setTag(tag === item ? 'all' : item)}
                  aria-pressed={tag === item}
                  className="min-h-8 rounded-xl px-2.5 text-xs font-bold text-muted ring-1 ring-line transition hover:text-ink aria-pressed:bg-accent/10 aria-pressed:text-accent"
                >
                  #{item}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="mt-4 flex items-center justify-between gap-2">
          <p className="text-[11px] font-semibold text-muted">
            {entries ? `${results.length} ${results.length === 1 ? 'entry' : 'entries'}${results.length === 250 ? ' (first 250)' : ''}` : 'Searching…'}
          </p>
          {hasFilters && (
            <Button variant="secondary" className="min-h-9 px-3 text-[11px]" onClick={clearFilters}>
              <Icon name="close" size={12} />
              Clear filters
            </Button>
          )}
        </div>
      </section>

      <section className="mt-4 space-y-2">
        {!entries && <div className="h-32 animate-pulse rounded-3xl bg-surface" />}

        {entries && results.length === 0 && (
          <EmptyState
            icon="search"
            title="No days match"
            description="Try a shorter keyword, clear a filter, or widen the date range. Entries from archived logs still show up here."
          >
            {hasFilters && (
              <Button variant="secondary" onClick={clearFilters}>
                Clear filters
              </Button>
            )}
          </EmptyState>
        )}

        {results.map((entry) => {
          const log = logMap.get(entry.logId);
          if (!log) return null;
          return (
            <button
              key={entry.id}
              type="button"
              onClick={() => setSheet({ log, entry })}
              className="flex w-full items-start gap-3 rounded-2xl bg-surface p-3 text-left ring-1 ring-line/60 transition hover:ring-accent/40"
            >
              <LogIcon log={log} size="sm" />
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-2">
                  <span className="truncate text-sm font-extrabold">{log.name}</span>
                  <span className="shrink-0 text-[11px] font-semibold text-muted">{formatMediumDate(entry.date)}</span>
                </span>
                <span className="mt-0.5 block text-xs font-semibold text-ink/80">{valueLabel(log, entry)}</span>
                {entry.note && <span className="mt-0.5 line-clamp-2 block text-xs leading-relaxed text-muted">{entry.note}</span>}
                <span className="mt-1 flex flex-wrap items-center gap-1.5">
                  {entry.tags.map((item) => (
                    <span key={item} className="rounded-lg bg-accent/10 px-1.5 py-0.5 text-[10px] font-bold text-accent">
                      #{item}
                    </span>
                  ))}
                  {entry.photos.length > 0 && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-muted">
                      <Icon name="image" size={11} />
                      {entry.photos.length}
                    </span>
                  )}
                </span>
              </span>
            </button>
          );
        })}
      </section>

      {sheet && (
        <EntrySheet
          key={`${sheet.log.id}-${sheet.entry.date}`}
          log={sheet.log}
          dateKey={sheet.entry.date}
          entry={sheet.entry}
          onClose={() => setSheet(null)}
        />
      )}
    </div>
  );
}
