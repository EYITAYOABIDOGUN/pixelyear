import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { PageHeader } from '../components/layout/PageHeader';
import { LogIcon } from '../components/logs/LogIcon';
import { Button, IconButton } from '../components/ui/Button';
import { ConfirmDialog } from '../components/ui/Dialog';
import { EmptyState } from '../components/ui/EmptyState';
import { Icon } from '../components/ui/Icon';
import { db } from '../db/db';
import { deleteLog, reorderLogs, restoreDeletedLog, setArchived } from '../db/logs.repo';
import { PRESETS, createLogFromPreset, presetColor, type LogPreset } from '../db/seed';
import { updateSettings } from '../db/settings.repo';
import { useActiveLogs } from '../hooks/useLogs';
import { useUndo } from '../hooks/useUndo';
import type { Log } from '../types/models';
import { LOG_TYPE_LABELS } from '../types/models';
import { withAlpha } from '../utils/palette';
import { rememberLastLog } from '../utils/lastLog';

export function LogsPage() {
  const logs = useActiveLogs();
  const allLogs = useLiveQuery(() => db.logs.orderBy('order').toArray(), []);
  const navigate = useNavigate();
  const undo = useUndo();
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Log | null>(null);
  const [showArchived, setShowArchived] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const archived = allLogs?.filter((log) => log.archived) ?? [];

  async function addPreset(preset: LogPreset) {
    setBusyKey(preset.key);
    setError(null);
    try {
      const log = await createLogFromPreset(preset);
      rememberLastLog(log.id);
      await updateSettings({ defaultLogId: log.id });
      navigate('/');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not add this log.');
      setBusyKey(null);
    }
  }

  async function move(index: number, direction: -1 | 1) {
    if (!logs) return;
    const next = [...logs];
    const target = index + direction;
    if (target < 0 || target >= next.length) return;
    const [item] = next.splice(index, 1);
    if (!item) return;
    next.splice(target, 0, item);
    await reorderLogs(next.map((log) => log.id));
  }

  async function archive(log: Log) {
    await setArchived(log.id, true);
    if (logs?.length === 1) await updateSettings({ defaultLogId: undefined });
    undo.show(`Archived “${log.name}”`, async () => {
      await setArchived(log.id, false);
      await updateSettings({ defaultLogId: log.id });
    });
  }

  async function restore(log: Log) {
    await setArchived(log.id, false);
    undo.show(`Restored “${log.name}”`, () => setArchived(log.id, true));
  }

  async function remove() {
    if (!confirmDelete) return;
    setDeleting(true);
    try {
      const deleted = await deleteLog(confirmDelete.id);
      setConfirmDelete(null);
      if (deleted) {
        undo.show(`Deleted “${deleted.log.name}” and ${deleted.entries.length} entries`, () => restoreDeletedLog(deleted));
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not delete this log.');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="Logs"
        subtitle="Small daily questions, in your own words."
        actions={
          <>
            <Link
              to="/search"
              aria-label="Search entries"
              className="inline-flex h-11 w-11 items-center justify-center rounded-2xl text-muted transition hover:bg-raised hover:text-ink"
            >
              <Icon name="search" />
            </Link>
            <Button onClick={() => navigate('/logs/new')} className="px-4">
              <Icon name="plus" size={16} />
              New
            </Button>
          </>
        }
      />

      {error && (
        <p role="alert" className="mb-4 rounded-2xl bg-bad/10 px-4 py-3 text-sm font-semibold text-bad">
          {error}
        </p>
      )}

      {logs && logs.length === 0 && (
        <EmptyState
          icon="list"
          title="No logs yet"
          description="Start from a preset below, or build one from scratch with your own name, icon and levels."
        />
      )}

      {logs && logs.length > 0 && (
        <div className="space-y-2">
          {logs.map((log, index) => (
            <div
              key={log.id}
              className="flex min-h-[68px] items-center gap-2 rounded-2xl bg-surface p-2.5 pr-2 ring-1 ring-line/60 transition hover:ring-accent/40"
            >
              <Link to={`/logs/${log.id}`} className="flex min-w-0 flex-1 items-center gap-3 rounded-xl p-1">
                <LogIcon log={log} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-extrabold">{log.name}</span>
                  <span className="mt-0.5 block text-xs text-muted">
                    {LOG_TYPE_LABELS[log.type]}
                    {log.unit ? ` · ${log.unit}` : ''}
                    {log.levels.length > 0 ? ` · ${log.levels.length} levels` : ''}
                  </span>
                </span>
              </Link>
              <div className="flex shrink-0 items-center">
                <IconButton label={`Move ${log.name} up`} disabled={index === 0} onClick={() => void move(index, -1)} className="h-9 w-8">
                  <Icon name="arrowUp" size={15} />
                </IconButton>
                <IconButton
                  label={`Move ${log.name} down`}
                  disabled={index === logs.length - 1}
                  onClick={() => void move(index, 1)}
                  className="h-9 w-8"
                >
                  <Icon name="arrowDown" size={15} />
                </IconButton>
                <IconButton label={`Archive ${log.name}`} onClick={() => void archive(log)} className="h-9 w-8">
                  <Icon name="archive" size={15} />
                </IconButton>
                <IconButton label={`Delete ${log.name}`} onClick={() => setConfirmDelete(log)} className="h-9 w-8 text-bad hover:text-bad">
                  <Icon name="trash" size={15} />
                </IconButton>
              </div>
            </div>
          ))}
        </div>
      )}

      <section className="mt-7">
        <div className="mb-2 flex items-end justify-between px-1">
          <h2 className="text-xs font-extrabold uppercase tracking-wide text-muted">Preset library</h2>
          <span className="text-[11px] text-muted">Tap to add</span>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {PRESETS.map((preset) => {
            const color = presetColor(preset);
            const busy = busyKey === preset.key;
            return (
              <button
                key={preset.key}
                type="button"
                disabled={busyKey !== null}
                onClick={() => void addPreset(preset)}
                className="flex min-h-[68px] items-start gap-3 rounded-2xl bg-surface p-3 text-left ring-1 ring-line/60 transition hover:ring-accent/40 disabled:opacity-60"
              >
                <span
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                  style={{ backgroundColor: withAlpha(color, 0.16), color }}
                  aria-hidden="true"
                >
                  <Icon name={preset.icon} size={19} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-extrabold">{busy ? 'Adding…' : preset.name}</span>
                  <span className="mt-0.5 line-clamp-1 block text-xs text-muted">{preset.description}</span>
                </span>
                <Icon name="plus" size={15} className="mt-1 text-muted" />
              </button>
            );
          })}
        </div>
      </section>

      {archived.length > 0 && (
        <section className="mt-7">
          <button
            type="button"
            onClick={() => setShowArchived((value) => !value)}
            className="flex min-h-11 w-full items-center justify-between rounded-2xl px-1 text-xs font-extrabold uppercase tracking-wide text-muted"
            aria-expanded={showArchived}
          >
            <span>Archived · {archived.length}</span>
            <Icon name="chevronDown" size={15} className={showArchived ? 'rotate-180 transition' : 'transition'} />
          </button>
          {showArchived && (
            <div className="mt-2 space-y-2">
              {archived.map((log) => (
                <div key={log.id} className="flex min-h-[60px] items-center gap-3 rounded-2xl bg-surface/60 p-2.5 ring-1 ring-line/60">
                  <LogIcon log={log} size="sm" />
                  <span className="min-w-0 flex-1 truncate text-sm font-bold text-muted">{log.name}</span>
                  <Button variant="secondary" className="min-h-10 px-3 text-xs" onClick={() => void restore(log)}>
                    Restore
                  </Button>
                  <IconButton label={`Delete ${log.name}`} onClick={() => setConfirmDelete(log)} className="text-bad hover:text-bad">
                    <Icon name="trash" size={15} />
                  </IconButton>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      <p className="mt-6 px-1 text-[11px] leading-relaxed text-muted">
        Presets are starting points. Rename them, change labels and colours, reorder them, or archive the ones you don&apos;t need —
        no limits, no premium tier.
      </p>

      {confirmDelete && (
        <ConfirmDialog
          title={`Delete “${confirmDelete.name}”?`}
          description={`This removes the log and every day logged with it. You can undo for a few seconds afterwards, but a backup is the only permanent safety net.`}
          confirmLabel="Delete log"
          destructive
          busy={deleting}
          onConfirm={() => void remove()}
          onClose={() => setConfirmDelete(null)}
        />
      )}
    </div>
  );
}
