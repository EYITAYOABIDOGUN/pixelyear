import { useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { PageHeader } from '../components/layout/PageHeader';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { ConfirmDialog } from '../components/ui/Dialog';
import { Icon } from '../components/ui/Icon';
import { db } from '../db/db';
import { clearAllData, exportBackup, importBackup } from '../db/backup.repo';
import { useActiveLogs } from '../hooks/useLogs';
import { useSettings } from '../hooks/useSettings';
import { isNativeApp } from '../native/notifications';
import type { BackupFile, ImportSummary } from '../types/backup';
import { BACKUP_VERSION } from '../types/backup';
import { backupFileName, parseBackup } from '../utils/backup';
import { csvFileName, entriesToCsv } from '../utils/csv';
import { formatMediumDate } from '../utils/dates';
import { canvasToPng, renderYearGrid, saveBlob } from '../utils/exportImage';
import { formatBytes } from '../utils/format';
import type { Entry } from '../types/models';

const LAST_BACKUP_KEY = 'pixelyear:last-backup';
const YEAR_OPTIONS = Array.from({ length: 37 }, (_, index) => new Date().getFullYear() - index);

function readLastBackup(): string | null {
  try {
    return localStorage.getItem(LAST_BACKUP_KEY);
  } catch {
    return null;
  }
}

export function BackupPage() {
  const settings = useSettings();
  const logs = useActiveLogs();
  const native = isNativeApp();
  const fileInput = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<BackupFile | null>(null);
  const [pendingName, setPendingName] = useState('');
  const [mode, setMode] = useState<'merge' | 'replace'>('merge');
  const [summary, setSummary] = useState<ImportSummary | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmReplace, setConfirmReplace] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [lastBackup, setLastBackup] = useState(readLastBackup);
  const [csvLogId, setCsvLogId] = useState('');
  const [csvYear, setCsvYear] = useState<'all' | number>(new Date().getFullYear());
  const [pngLogId, setPngLogId] = useState('');
  const [pngYear, setPngYear] = useState(new Date().getFullYear());

  const counts = useLiveQuery(async () => {
    const [logCount, entryCount, photos] = await Promise.all([
      db.logs.count(),
      db.entries.count(),
      db.entries.toArray(),
    ]);
    return {
      logs: logCount,
      entries: entryCount,
      photos: photos.reduce((total, entry) => total + entry.photos.length, 0),
      bytes: photos.reduce((total, entry) => total + entry.photos.reduce((sum, photo) => sum + photo.bytes, 0), 0),
    };
  }, []);

  const csvLog = logs?.find((log) => log.id === csvLogId) ?? logs?.[0];
  const pngLog = logs?.find((log) => log.id === pngLogId) ?? logs?.[0];

  const pngEntries = useLiveQuery(async () => {
    if (!pngLog) return new Map<string, Entry>();
    const rows = await db.entries
      .where('[logId+date]')
      .between([pngLog.id, `${pngYear}-01-01`], [pngLog.id, `${pngYear}-12-31`], true, true)
      .toArray();
    return new Map(rows.map((row) => [row.date, row]));
  }, [pngLog, pngYear]);

  async function downloadBackup() {
    setBusy('backup');
    setError(null);
    try {
      const backup = await exportBackup();
      const blob = new Blob([JSON.stringify(backup)], { type: 'application/json' });
      await saveBlob(blob, backupFileName());
      const stamp = new Date().toISOString();
      setLastBackup(stamp);
      try {
        localStorage.setItem(LAST_BACKUP_KEY, stamp);
      } catch {
        // The download still succeeded even if the timestamp cannot be saved.
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not create the backup.');
    } finally {
      setBusy(null);
    }
  }

  async function chooseFile(files: FileList | null) {
    const file = files?.[0];
    if (!file) return;
    setError(null);
    setSummary(null);
    setBusy('reading');
    try {
      if (file.size > 200 * 1024 * 1024) throw new Error('That file is larger than 200 MB. Is it really a PixelYear backup?');
      const text = await file.text();
      const parsed = parseBackup(text);
      setPending(parsed);
      setPendingName(file.name);
      setMode('merge');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not read that backup file.');
      setPending(null);
    } finally {
      setBusy(null);
      if (fileInput.current) fileInput.current.value = '';
    }
  }

  async function runImport() {
    if (!pending) return;
    setBusy('import');
    setError(null);
    try {
      const result = await importBackup(pending, mode);
      setSummary(result);
      setPending(null);
      setPendingName('');
      setConfirmReplace(false);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The import failed. Your existing data was not changed.');
    } finally {
      setBusy(null);
    }
  }

  async function eraseEverything() {
    setBusy('clear');
    setError(null);
    try {
      await clearAllData();
      setConfirmClear(false);
      setSummary(null);
      setPending(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not clear the data.');
    } finally {
      setBusy(null);
    }
  }

  async function exportCsv() {
    if (!csvLog) return;
    setBusy('csv');
    setError(null);
    try {
      const entries =
        csvYear === 'all'
          ? await db.entries.where('logId').equals(csvLog.id).toArray()
          : await db.entries
              .where('[logId+date]')
              .between([csvLog.id, `${csvYear}-01-01`], [csvLog.id, `${csvYear}-12-31`], true, true)
              .toArray();
      if (entries.length === 0) {
        setError(`“${csvLog.name}” has no entries for ${csvYear === 'all' ? 'any year' : csvYear}.`);
        return;
      }
      const blob = new Blob([entriesToCsv(csvLog, entries)], { type: 'text/csv;charset=utf-8' });
      await saveBlob(blob, csvFileName(csvLog, csvYear));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not create the CSV.');
    } finally {
      setBusy(null);
    }
  }

  async function exportPng() {
    if (!pngLog) return;
    setBusy('png');
    setError(null);
    try {
      const entries = await db.entries
        .where('[logId+date]')
        .between([pngLog.id, `${pngYear}-01-01`], [pngLog.id, `${pngYear}-12-31`], true, true)
        .toArray();
      if (entries.length === 0) {
        setError(`There are no pixels to export for ${pngLog.name} in ${pngYear}.`);
        return;
      }
      const map = new Map(entries.map((entry) => [entry.date, entry]));
      const canvas = renderYearGrid({ log: pngLog, year: pngYear, entries: map, accent: settings?.accent ?? '#6E63EF' });
      const blob = await canvasToPng(canvas);
      await saveBlob(blob, `pixelyear-${pngLog.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${pngYear}.png`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not create the PNG.');
    } finally {
      setBusy(null);
    }
  }

  return (
    <div>
      <PageHeader title="Backup & export" subtitle="Your data has one home. Keep a copy somewhere else." backTo="/settings" />

      <div className="mb-4 flex items-start gap-2.5 rounded-3xl bg-warn/10 p-4 ring-1 ring-warn/20">
        <span className="mt-0.5 shrink-0 text-warn">
          <Icon name="warning" size={18} />
        </span>
        <div>
          <p className="text-sm font-extrabold text-warn">Back up regularly</p>
          <p className="mt-0.5 text-xs leading-relaxed text-ink/80">
            {native
              ? 'Everything lives in this app on this device. Uninstalling PixelYear, clearing its storage or losing the phone deletes it permanently. A JSON backup is your only copy that can move.'
              : 'Everything lives in this browser on this device. Clearing site data, resetting the browser or losing the phone deletes it permanently. A JSON backup is your only copy that can move.'}
          </p>
        </div>
      </div>

      {error && (
        <p role="alert" className="mb-4 rounded-2xl bg-bad/10 px-4 py-3 text-sm font-semibold text-bad">
          {error}
        </p>
      )}

      {summary && (
        <div className="mb-4 rounded-2xl bg-good/10 px-4 py-3 text-sm font-semibold text-good">
          <p>
            Imported: {summary.logsAdded} new logs, {summary.entriesAdded} new entries, {summary.entriesUpdated} updated,{' '}
            {summary.photosRestored} photos.
          </p>
          <p className="mt-1 text-xs font-medium text-ink/70">
            {summary.orphansSkipped > 0 ? `${summary.orphansSkipped} entries were skipped because their log was missing. ` : ''}
            Check the grid, then export a fresh backup.
          </p>
        </div>
      )}

      <div className="space-y-4">
        <Card title="Full backup (JSON)" description="Logs, entries, notes, tags, photos and settings in one file.">
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button onClick={() => void downloadBackup()} disabled={busy !== null} className="flex-1">
              <Icon name="download" size={16} />
              {busy === 'backup' ? 'Packing…' : 'Export backup'}
            </Button>
            <Button variant="secondary" onClick={() => fileInput.current?.click()} disabled={busy !== null} className="flex-1">
              <Icon name="upload" size={16} />
              {busy === 'reading' ? 'Reading…' : 'Import backup'}
            </Button>
          </div>
          <input
            ref={fileInput}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(event) => void chooseFile(event.target.files)}
          />
          <p className="mt-2 text-[11px] leading-relaxed text-muted">
            {lastBackup ? `Last backup exported ${formatMediumDate(lastBackup.slice(0, 10))}. ` : 'No backup exported on this device yet. '}
            Backups include PIN settings but never upload anywhere.
          </p>

          {pending && (
            <div className="mt-4 rounded-2xl border border-line bg-raised/50 p-3">
              <p className="truncate text-xs font-bold">{pendingName}</p>
              <p className="mt-0.5 text-[11px] text-muted">
                {pending.logs.length} logs · {pending.entries.length} entries · exported {formatMediumDate(pending.exportedAt.slice(0, 10))}
              </p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setMode('merge')}
                  aria-pressed={mode === 'merge'}
                  className={`rounded-2xl border px-3 py-2 text-left text-xs font-bold transition ${
                    mode === 'merge' ? 'border-accent/50 bg-accent/10 text-accent' : 'border-line bg-surface text-muted'
                  }`}
                >
                  Merge
                  <span className="mt-0.5 block text-[10px] font-semibold text-muted">Keep what is here; add and update.</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMode('replace')}
                  aria-pressed={mode === 'replace'}
                  className={`rounded-2xl border px-3 py-2 text-left text-xs font-bold transition ${
                    mode === 'replace' ? 'border-bad/50 bg-bad/10 text-bad' : 'border-line bg-surface text-muted'
                  }`}
                >
                  Replace
                  <span className="mt-0.5 block text-[10px] font-semibold text-muted">Erase current data first.</span>
                </button>
              </div>
              <div className="mt-3 flex gap-2">
                <Button variant="secondary" className="flex-1" onClick={() => setPending(null)} disabled={busy !== null}>
                  Cancel
                </Button>
                <Button
                  variant={mode === 'replace' ? 'danger' : 'primary'}
                  className={mode === 'replace' ? 'flex-1 bg-bad text-white hover:bg-bad/90' : 'flex-1'}
                  onClick={() => (mode === 'replace' ? setConfirmReplace(true) : void runImport())}
                  disabled={busy !== null}
                >
                  {busy === 'import' ? 'Importing…' : `Import (${mode})`}
                </Button>
              </div>
            </div>
          )}
        </Card>

        <Card title="CSV per log" description="A spreadsheet-friendly copy. Photos are not included.">
          {(logs?.length ?? 0) === 0 ? (
            <p className="text-xs text-muted">Create a log first.</p>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <select
                  value={csvLog?.id ?? ''}
                  onChange={(event) => setCsvLogId(event.target.value)}
                  aria-label="Choose a log for CSV"
                  className="h-11 rounded-xl bg-raised px-3 text-sm font-bold text-ink outline-none ring-accent focus:ring-2"
                >
                  {(logs ?? []).map((log) => (
                    <option key={log.id} value={log.id}>
                      {log.name}
                    </option>
                  ))}
                </select>
                <select
                  value={csvYear}
                  onChange={(event) => setCsvYear(event.target.value === 'all' ? 'all' : Number(event.target.value))}
                  aria-label="Choose a year for CSV"
                  className="h-11 rounded-xl bg-raised px-3 text-sm font-bold text-ink outline-none ring-accent focus:ring-2"
                >
                  <option value="all">All years</option>
                  {YEAR_OPTIONS.map((year) => (
                    <option key={year} value={year}>
                      {year}
                    </option>
                  ))}
                </select>
              </div>
              <Button className="mt-3" fullWidth onClick={() => void exportCsv()} disabled={busy !== null || !csvLog}>
                <Icon name="download" size={16} />
                {busy === 'csv' ? 'Writing CSV…' : native ? 'Export CSV' : 'Download CSV'}
              </Button>
              <p className="mt-2 text-[11px] leading-relaxed text-muted">
                Includes date, value, label, note, tags and photo count. Opens cleanly in Excel, Numbers and Google Sheets.
              </p>
            </>
          )}
        </Card>

        <Card title="Year grid PNG" description="A poster of one log's year, ready to share or print.">
          {(logs?.length ?? 0) === 0 ? (
            <p className="text-xs text-muted">Create a log and log a few days first.</p>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <select
                  value={pngLog?.id ?? ''}
                  onChange={(event) => setPngLogId(event.target.value)}
                  aria-label="Choose a log for PNG"
                  className="h-11 rounded-xl bg-raised px-3 text-sm font-bold text-ink outline-none ring-accent focus:ring-2"
                >
                  {(logs ?? []).map((log) => (
                    <option key={log.id} value={log.id}>
                      {log.name}
                    </option>
                  ))}
                </select>
                <select
                  value={pngYear}
                  onChange={(event) => setPngYear(Number(event.target.value))}
                  aria-label="Choose a year for PNG"
                  className="h-11 rounded-xl bg-raised px-3 text-sm font-bold text-ink outline-none ring-accent focus:ring-2"
                >
                  {YEAR_OPTIONS.map((year) => (
                    <option key={year} value={year}>
                      {year}
                    </option>
                  ))}
                </select>
              </div>
              <Button className="mt-3" fullWidth onClick={() => void exportPng()} disabled={busy !== null || !pngLog}>
                <Icon name="image" size={16} />
                {busy === 'png' ? 'Drawing…' : native ? 'Export year PNG' : 'Download year PNG'}
              </Button>
              <p className="mt-2 text-[11px] leading-relaxed text-muted">
                {pngEntries ? `${pngEntries.size} pixels in ${pngYear}.` : 'Loading pixels…'} Rendered locally at high resolution.
              </p>
            </>
          )}
        </Card>

        <Card title="What is stored here" description="A quick health check before you back up.">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <div className="rounded-2xl bg-raised/70 px-3 py-2.5">
              <p className="text-[10px] font-extrabold uppercase tracking-wide text-muted">Logs</p>
              <p className="mt-0.5 text-lg font-extrabold tabular-nums">{counts?.logs ?? '—'}</p>
            </div>
            <div className="rounded-2xl bg-raised/70 px-3 py-2.5">
              <p className="text-[10px] font-extrabold uppercase tracking-wide text-muted">Entries</p>
              <p className="mt-0.5 text-lg font-extrabold tabular-nums">{counts?.entries ?? '—'}</p>
            </div>
            <div className="rounded-2xl bg-raised/70 px-3 py-2.5">
              <p className="text-[10px] font-extrabold uppercase tracking-wide text-muted">Photos</p>
              <p className="mt-0.5 text-lg font-extrabold tabular-nums">{counts?.photos ?? '—'}</p>
            </div>
            <div className="rounded-2xl bg-raised/70 px-3 py-2.5">
              <p className="text-[10px] font-extrabold uppercase tracking-wide text-muted">Photo size</p>
              <p className="mt-0.5 text-lg font-extrabold tabular-nums">{counts ? formatBytes(counts.bytes) : '—'}</p>
            </div>
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-muted">
            Backup format v{BACKUP_VERSION}. Imports are validated before anything is written; a damaged file leaves your
            current data untouched.
          </p>
        </Card>

        <Card title="Erase everything" description="Start from a blank year. This cannot be undone.">
          <div className="flex items-start gap-2 rounded-2xl bg-bad/10 px-3 py-2.5 text-[11px] leading-relaxed text-ink">
            <span className="mt-0.5 shrink-0 text-bad">
              <Icon name="warning" size={14} />
            </span>
            <p>
              Deletes every log, entry, note, tag and photo, and resets settings. Export a JSON backup first if you might
              want this year back.
            </p>
          </div>
          <Button
            variant="danger"
            className="mt-3"
            onClick={() => setConfirmClear(true)}
            disabled={busy !== null || (counts?.logs ?? 0) === 0}
          >
            <Icon name="trash" size={16} />
            {busy === 'clear' ? 'Erasing…' : 'Erase all data'}
          </Button>
        </Card>
      </div>

      {confirmReplace && (
        <ConfirmDialog
          title="Replace all current data?"
          description="Every log, entry, note, tag and photo currently on this device will be erased, then the backup will be restored. This cannot be undone."
          confirmLabel="Replace everything"
          destructive
          busy={busy === 'import'}
          onConfirm={() => void runImport()}
          onClose={() => setConfirmReplace(false)}
        />
      )}

      {confirmClear && (
        <ConfirmDialog
          title="Erase everything on this device?"
          description="Every log, entry, note, tag and photo will be permanently deleted and settings reset. The app will return to the welcome screen. This cannot be undone; a backup is the only way back."
          confirmLabel="Erase everything"
          destructive
          busy={busy === 'clear'}
          onConfirm={() => void eraseEverything()}
          onClose={() => setConfirmClear(false)}
        />
      )}
    </div>
  );
}
