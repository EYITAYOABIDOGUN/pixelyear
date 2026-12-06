import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { EntrySheet } from '../components/entries/EntrySheet';
import { LogLegend } from '../components/grid/LogLegend';
import { YearGrid } from '../components/grid/YearGrid';
import { PageHeader } from '../components/layout/PageHeader';
import { LogIcon } from '../components/logs/LogIcon';
import { Button, IconButton } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { ConfirmDialog } from '../components/ui/Dialog';
import { EmptyState } from '../components/ui/EmptyState';
import { Icon } from '../components/ui/Icon';
import { db } from '../db/db';
import { deleteLog, restoreDeletedLog, setArchived } from '../db/logs.repo';
import { useUndo } from '../hooks/useUndo';
import type { Entry } from '../types/models';
import { LOG_TYPE_LABELS } from '../types/models';
import { formatMediumDate, todayKey } from '../utils/dates';
import { formatBytes } from '../utils/format';
import { valueLabel } from '../utils/stats';

export function LogDetailPage() {
  const { logId } = useParams();
  const data = useLiveQuery(async () => ({ log: logId ? await db.logs.get(logId) : undefined }), [logId]);
  const log = data?.log;
  const navigate = useNavigate();
  const undo = useUndo();
  const [year, setYear] = useState(new Date().getFullYear());
  const [sheetDate, setSheetDate] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const entries = useLiveQuery(async () => {
    if (!logId) return new Map<string, Entry>();
    const rows = await db.entries
      .where('[logId+date]')
      .between([logId, `${year}-01-01`], [logId, `${year}-12-31`], true, true)
      .toArray();
    return new Map(rows.map((row) => [row.date, row]));
  }, [logId, year]);

  const allEntries = useLiveQuery(() => (logId ? db.entries.where('logId').equals(logId).count() : 0), [logId]);
  const photoBytes = useLiveQuery(async () => {
    if (!logId) return 0;
    const rows = await db.entries.where('logId').equals(logId).toArray();
    return rows.reduce((total, entry) => total + entry.photos.reduce((sum, photo) => sum + photo.bytes, 0), 0);
  }, [logId]);

  const list = useMemo(
    () =>
      Array.from(entries?.values() ?? [])
        .sort((a, b) => b.date.localeCompare(a.date))
        .slice(0, 60),
    [entries],
  );

  if (!data) {
    return (
      <div>
        <PageHeader title="Log" backTo="/logs" />
        <div className="h-40 animate-pulse rounded-3xl bg-surface ring-1 ring-line/60" />
      </div>
    );
  }

  if (!log) {
    return (
      <div>
        <PageHeader title="Log not found" backTo="/logs" />
        <EmptyState icon="search" title="This log is gone" description="It may have been deleted. Your other logs are safe.">
          <Button fullWidth onClick={() => navigate('/logs')}>
            Back to logs
          </Button>
        </EmptyState>
      </div>
    );
  }

  async function archive() {
    if (!log) return;
    await setArchived(log.id, true);
    navigate('/logs');
    undo.show(`Archived “${log.name}”`, () => setArchived(log.id, false));
  }

  async function remove() {
    if (!log) return;
    setDeleting(true);
    try {
      const deleted = await deleteLog(log.id);
      navigate('/logs');
      if (deleted) {
        undo.show(`Deleted “${deleted.log.name}” and ${deleted.entries.length} entries`, () => restoreDeletedLog(deleted));
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not delete this log.');
      setDeleting(false);
    }
  }

  const currentYear = new Date().getFullYear();

  return (
    <div>
      <PageHeader
        title={log.name}
        subtitle={`${LOG_TYPE_LABELS[log.type]}${log.unit ? ` · ${log.unit}` : ''} · ${allEntries ?? 0} entries all time`}
        backTo="/logs"
        actions={
          <>
            <Link
              to={`/stats?log=${log.id}`}
              aria-label="Open stats for this log"
              className="inline-flex h-11 w-11 items-center justify-center rounded-2xl text-muted transition hover:bg-raised hover:text-ink"
            >
              <Icon name="chart" />
            </Link>
            <Button variant="secondary" onClick={() => navigate(`/logs/${log.id}/edit`)} className="px-4">
              <Icon name="pencil" size={15} />
              Edit
            </Button>
          </>
        }
      />

      {error && (
        <p role="alert" className="mb-4 rounded-2xl bg-bad/10 px-4 py-3 text-sm font-semibold text-bad">
          {error}
        </p>
      )}

      <div className="mb-4 flex items-center gap-3 rounded-3xl bg-surface p-4 shadow-soft ring-1 ring-line/60">
        <LogIcon log={log} size="lg" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-extrabold">{log.name}</p>
          <p className="mt-0.5 text-xs text-muted">
            {log.levels.length > 0 ? log.levels.map((level) => level.label).join(' · ') : log.type === 'number' ? 'Numeric log' : 'Text log'}
          </p>
        </div>
        <span className="rounded-xl bg-raised px-2.5 py-1.5 text-[11px] font-bold text-muted">
          {photoBytes ? formatBytes(photoBytes) : 'No photos'}
        </span>
      </div>

      <section className="rounded-3xl bg-surface p-3 shadow-soft ring-1 ring-line/60 sm:p-4">
        <div className="mb-3 flex items-center justify-between">
          <IconButton label="Previous year" onClick={() => setYear((value) => value - 1)} disabled={year <= 1900}>
            <Icon name="chevronLeft" />
          </IconButton>
          <div className="text-center">
            <p className="text-lg font-extrabold tabular-nums">{year}</p>
            <p className="text-[11px] text-muted">{entries?.size ?? 0} logged</p>
          </div>
          <IconButton label="Next year" onClick={() => setYear((value) => value + 1)} disabled={year >= currentYear}>
            <Icon name="chevronRight" />
          </IconButton>
        </div>

        {!entries ? (
          <div className="h-48 animate-pulse rounded-2xl bg-raised" />
        ) : (
          <YearGrid log={log} year={year} entries={entries} today={todayKey()} onPick={setSheetDate} />
        )}

        <div className="mt-3 border-t border-line/60 pt-3">
          <LogLegend log={log} />
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] text-muted">Tap a pixel to edit or backfill.</p>
            <Button
              variant="secondary"
              className="min-h-9 px-3 text-[11px]"
              onClick={() => setSheetDate(todayKey())}
            >
              <Icon name="plus" size={13} />
              Log today
            </Button>
          </div>
        </div>
      </section>

      <section className="mt-5">
        <div className="mb-2 flex items-end justify-between px-1">
          <h2 className="text-xs font-extrabold uppercase tracking-wide text-muted">Entries in {year}</h2>
          <span className="text-[11px] text-muted">Newest first</span>
        </div>

        {entries && list.length === 0 && (
          <EmptyState
            icon="calendar"
            title="Nothing logged yet"
            description={`Tap any day in ${year} to add the first entry. You can backfill months of days without limits.`}
          >
            <Button fullWidth onClick={() => setSheetDate(todayKey())}>
              Log today
            </Button>
          </EmptyState>
        )}

        <div className="space-y-2">
          {list.map((entry) => (
            <button
              key={entry.id}
              type="button"
              onClick={() => setSheetDate(entry.date)}
              className="flex w-full items-start gap-3 rounded-2xl bg-surface p-3 text-left ring-1 ring-line/60 transition hover:ring-accent/40"
            >
              <span className="mt-0.5 flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-xl bg-raised text-center">
                <span className="text-[9px] font-extrabold uppercase leading-none text-muted">{formatMediumDate(entry.date).split(' ')[1]}</span>
                <span className="text-sm font-extrabold leading-tight tabular-nums">{Number(entry.date.slice(8, 10))}</span>
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-bold">{valueLabel(log, entry) || 'Entry'}</span>
                {entry.note && <span className="mt-0.5 line-clamp-2 block text-xs leading-relaxed text-muted">{entry.note}</span>}
                <span className="mt-1 flex flex-wrap items-center gap-1.5">
                  {entry.tags.map((tag) => (
                    <span key={tag} className="rounded-lg bg-accent/10 px-1.5 py-0.5 text-[10px] font-bold text-accent">
                      #{tag}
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
              <Icon name="chevronRight" size={15} className="mt-2 text-muted" />
            </button>
          ))}
        </div>
      </section>

      <Card title="Log controls" description="Archive hides the log but keeps its history. Delete removes everything." className="mt-5">
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => void archive()}>
            <Icon name="archive" size={15} />
            Archive log
          </Button>
          <Button variant="danger" onClick={() => setConfirmDelete(true)}>
            <Icon name="trash" size={15} />
            Delete log
          </Button>
        </div>
      </Card>

      {sheetDate && (
        <EntrySheet
          key={`${log.id}-${sheetDate}`}
          log={log}
          dateKey={sheetDate}
          entry={entries?.get(sheetDate)}
          onClose={() => setSheetDate(null)}
        />
      )}

      {confirmDelete && (
        <ConfirmDialog
          title={`Delete “${log.name}”?`}
          description="Every entry, note, tag and photo in this log will be removed. Undo is temporary; a backup is permanent."
          confirmLabel="Delete log"
          destructive
          busy={deleting}
          onConfirm={() => void remove()}
          onClose={() => setConfirmDelete(false)}
        />
      )}
    </div>
  );
}
