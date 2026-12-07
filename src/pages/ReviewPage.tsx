import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { PageHeader } from '../components/layout/PageHeader';
import { LogIcon } from '../components/logs/LogIcon';
import { MiniYearGrid } from '../components/review/MiniYearGrid';
import { StatTile } from '../components/stats/StatTile';
import { Button, IconButton } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { Icon } from '../components/ui/Icon';
import { Logo } from '../components/ui/Logo';
import { db } from '../db/db';
import { useActiveLogs } from '../hooks/useLogs';
import { isNativeApp } from '../native/notifications';
import { useSettings } from '../hooks/useSettings';
import type { Entry } from '../types/models';
import { logColor } from '../utils/entryColor';
import { addMonthsToKey, parseKey } from '../utils/dates';
import { canvasToPng, renderReviewCard, saveBlob } from '../utils/exportImage';
import { analyzeLog, formatNumber, MONTH_LABELS } from '../utils/stats';

export function ReviewPage() {
  const [params] = useSearchParams();
  const settings = useSettings();
  const logs = useActiveLogs();
  const native = isNativeApp();
  const [year, setYear] = useState(() => Number(params.get('year')) || new Date().getFullYear());
  const [primaryId, setPrimaryId] = useState('');
  const [working, setWorking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shared, setShared] = useState(false);

  const yearEntries = useLiveQuery(
    () => db.entries.where('date').between(`${year}-01-01`, `${year}-12-31`, true, true).toArray(),
    [year],
  );

  const byLog = useMemo(() => {
    const map = new Map<string, Entry[]>();
    for (const entry of yearEntries ?? []) {
      const list = map.get(entry.logId) ?? [];
      list.push(entry);
      map.set(entry.logId, list);
    }
    return map;
  }, [yearEntries]);

  const busyLog = useMemo(() => {
    if (!logs) return undefined;
    return [...logs].sort((a, b) => (byLog.get(b.id)?.length ?? 0) - (byLog.get(a.id)?.length ?? 0))[0];
  }, [byLog, logs]);

  const primaryLog = logs?.find((log) => log.id === primaryId) ?? busyLog;
  const primaryEntries = useMemo(
    () => new Map((primaryLog ? byLog.get(primaryLog.id) ?? [] : []).map((entry) => [entry.date, entry])),
    [byLog, primaryLog],
  );
  const stats = useMemo(
    () => (primaryLog ? analyzeLog(primaryLog, Array.from(primaryEntries.values()), year) : null),
    [primaryEntries, primaryLog, year],
  );

  const totals = useMemo(() => {
    const uniqueDays = new Set((yearEntries ?? []).map((entry) => entry.date));
    const monthCounts = Array.from({ length: 12 }, (_, month) => {
      const count = (yearEntries ?? []).filter((entry) => parseKey(entry.date).getMonth() === month).length;
      return { month, count };
    });
    const bestMonth = monthCounts.reduce((best, item) => (item.count > best.count ? item : best), monthCounts[0]!);
    return {
      entries: yearEntries?.length ?? 0,
      days: uniqueDays.size,
      logs: logs?.filter((log) => (byLog.get(log.id)?.length ?? 0) > 0).length ?? 0,
      bestMonth,
      monthCounts,
    };
  }, [byLog, logs, yearEntries]);

  const accent = settings?.accent ?? '#6E63EF';
  const color = primaryLog ? logColor(primaryLog) : accent;
  const currentYear = new Date().getFullYear();

  const headline = `${totals.entries} moments across ${totals.logs} ${totals.logs === 1 ? 'log' : 'logs'}. ${
    totals.bestMonth.count > 0 ? `${MONTH_LABELS[totals.bestMonth.month]} carried the most.` : ''
  }`.trim();

  const tiles = [
    { label: 'Days logged', value: `${totals.days}` },
    { label: 'Longest streak', value: stats ? `${stats.longestStreak} days` : '—' },
    { label: 'Most common', value: stats?.modeLabel ?? '—' },
    { label: 'Strongest month', value: totals.bestMonth.count > 0 ? (MONTH_LABELS[totals.bestMonth.month] ?? '—') : '—' },
  ];

  async function makeImage(): Promise<Blob | null> {
    if (!primaryLog) return null;
    const canvas = renderReviewCard({
      year,
      accent,
      log: primaryLog,
      entries: primaryEntries,
      tiles,
      headline,
    });
    return canvasToPng(canvas);
  }

  async function download() {
    setWorking(true);
    setError(null);
    try {
      const blob = await makeImage();
      if (!blob) throw new Error('Choose a log with entries first.');
      await saveBlob(blob, `pixelyear-${year}-review.png`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not create the image.');
    } finally {
      setWorking(false);
    }
  }

  async function share() {
    setWorking(true);
    setError(null);
    setShared(false);
    try {
      const blob = await makeImage();
      if (!blob) throw new Error('Choose a log with entries first.');
      const file = new File([blob], `pixelyear-${year}-review.png`, { type: 'image/png' });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: `My ${year} in pixels` });
        setShared(true);
      } else {
        await saveBlob(blob, `pixelyear-${year}-review.png`);
        setShared(true);
      }
    } catch (cause) {
      if (!(cause instanceof DOMException && cause.name === 'AbortError')) {
        setError(cause instanceof Error ? cause.message : 'Could not share the image. Try downloading instead.');
      }
    } finally {
      setWorking(false);
    }
  }

  const recentYear = Number(addMonthsToKey(`${year}-01-01`, 0).slice(0, 4));

  return (
    <div>
      <PageHeader
        title="Year in review"
        subtitle="A quiet look back, made from your own squares."
        backTo="/stats"
        actions={
          <div className="flex items-center">
            <IconButton label="Previous year" onClick={() => setYear((value) => value - 1)} disabled={year <= 1900}>
              <Icon name="chevronLeft" size={18} />
            </IconButton>
            <span className="min-w-[3.4rem] text-center text-sm font-extrabold tabular-nums">{year}</span>
            <IconButton label="Next year" onClick={() => setYear((value) => value + 1)} disabled={year >= currentYear}>
              <Icon name="chevronRight" size={18} />
            </IconButton>
          </div>
        }
      />

      {!logs && <div className="h-56 animate-pulse rounded-3xl bg-surface" />}

      {logs && logs.length === 0 && (
        <EmptyState icon="sparkle" title="Nothing to review yet" description="Log a few days first — even a week of pixels makes a nice card.">
          <Button fullWidth onClick={() => setYear(recentYear)}>
            This year
          </Button>
        </EmptyState>
      )}

      {logs && logs.length > 0 && !yearEntries && <div className="h-72 animate-pulse rounded-3xl bg-surface" />}

      {logs && logs.length > 0 && yearEntries && yearEntries.length === 0 && (
        <EmptyState
          icon="sparkle"
          title={`${year} is a blank canvas`}
          description="There are no entries in this year. Switch to another year, or start colouring today."
        >
          <Button fullWidth onClick={() => setYear(currentYear)}>
            Go to {currentYear}
          </Button>
        </EmptyState>
      )}

      {logs && logs.length > 0 && yearEntries && yearEntries.length > 0 && primaryLog && stats && (
        <div className="space-y-4">
          <section className="overflow-hidden rounded-[2rem] bg-gradient-to-br from-accent/20 via-surface to-surface p-5 shadow-soft ring-1 ring-line/60">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Logo size={30} />
                <span className="text-xs font-extrabold uppercase tracking-[0.18em] text-muted">PixelYear</span>
              </div>
              <span className="rounded-full bg-surface/80 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide text-muted">
                {totals.logs} {totals.logs === 1 ? 'log' : 'logs'}
              </span>
            </div>

            <h1 className="mt-5 text-6xl font-extrabold leading-none tracking-tight">{year}</h1>
            <p className="mt-3 max-w-sm text-sm font-semibold leading-relaxed text-ink/80">{headline}</p>

            <div className="mt-5 rounded-3xl bg-surface/80 p-3 ring-1 ring-line/50">
              <div className="mb-2 flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <LogIcon log={primaryLog} size="sm" />
                  <span className="truncate text-xs font-extrabold">{primaryLog.name}</span>
                </div>
                <span className="text-[10px] font-bold text-muted">{primaryEntries.size} pixels</span>
              </div>
              <MiniYearGrid log={primaryLog} year={year} entries={primaryEntries} />
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2">
              {tiles.map((tile) => (
                <StatTile key={tile.label} label={tile.label} value={tile.value} />
              ))}
            </div>
          </section>

          <Card title="Focus log" description="The card and grid above use this log. Export any log you like.">
            <select
              value={primaryLog.id}
              onChange={(event) => setPrimaryId(event.target.value)}
              aria-label="Choose focus log"
              className="h-11 w-full rounded-xl bg-raised px-3 text-sm font-bold text-ink outline-none ring-accent focus:ring-2"
            >
              {logs.map((log) => (
                <option key={log.id} value={log.id}>
                  {log.name} · {byLog.get(log.id)?.length ?? 0} entries
                </option>
              ))}
            </select>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <div className="rounded-2xl bg-raised/70 px-3 py-2.5">
                <p className="text-[10px] font-extrabold uppercase tracking-wide text-muted">Average</p>
                <p className="mt-0.5 text-lg font-extrabold tabular-nums">
                  {stats.average !== null ? `${formatNumber(stats.average)}${primaryLog.unit ? ` ${primaryLog.unit}` : ''}` : '—'}
                </p>
              </div>
              <div className="rounded-2xl bg-raised/70 px-3 py-2.5">
                <p className="text-[10px] font-extrabold uppercase tracking-wide text-muted">Coverage</p>
                <p className="mt-0.5 text-lg font-extrabold tabular-nums">{stats.coverage}%</p>
              </div>
            </div>
          </Card>

          <section className="rounded-3xl bg-surface p-4 shadow-soft ring-1 ring-line/60">
            <h2 className="text-sm font-extrabold">Your logs this year</h2>
            <div className="mt-3 space-y-2">
              {[...logs]
                .filter((log) => (byLog.get(log.id)?.length ?? 0) > 0)
                .sort((a, b) => (byLog.get(b.id)?.length ?? 0) - (byLog.get(a.id)?.length ?? 0))
                .map((log) => {
                  const count = byLog.get(log.id)?.length ?? 0;
                  return (
                    <div key={log.id} className="flex items-center gap-3 rounded-2xl bg-raised/60 px-3 py-2.5">
                      <LogIcon log={log} size="sm" />
                      <span className="min-w-0 flex-1 truncate text-sm font-bold">{log.name}</span>
                      <span className="shrink-0 text-xs font-extrabold tabular-nums text-muted">{count} days</span>
                    </div>
                  );
                })}
            </div>
          </section>

          <section className="rounded-3xl bg-surface p-4 shadow-soft ring-1 ring-line/60">
            <h2 className="text-sm font-extrabold">Months at a glance</h2>
            <div className="mt-3 grid grid-cols-12 items-end gap-1">
              {totals.monthCounts.map((item) => {
                const max = Math.max(1, ...totals.monthCounts.map((point) => point.count));
                return (
                  <div key={item.month} className="flex flex-col items-center gap-1">
                    <span className="text-[8px] font-bold tabular-nums text-muted">{item.count || ''}</span>
                    <span
                      className="w-full rounded-t-md"
                      style={{
                        height: `${Math.max(4, (item.count / max) * 64)}px`,
                        backgroundColor: item.count > 0 ? color : 'rgb(var(--line))',
                        opacity: item.count > 0 ? 0.85 : 0.5,
                      }}
                      title={`${MONTH_LABELS[item.month]}: ${item.count} entries`}
                    />
                    <span className="text-[7px] font-extrabold uppercase text-muted">{MONTH_LABELS[item.month]?.slice(0, 1)}</span>
                  </div>
                );
              })}
            </div>
          </section>

          <div className="flex flex-col gap-2 sm:flex-row">
            <Button fullWidth size="lg" onClick={() => void download()} disabled={working}>
              <Icon name="download" size={17} />
              {working ? 'Preparing…' : native ? 'Save PNG' : 'Download PNG'}
            </Button>
            {!native && 'share' in navigator && (
              <Button fullWidth size="lg" variant="secondary" onClick={() => void share()} disabled={working}>
                <Icon name="share" size={17} />
                Share image
              </Button>
            )}
          </div>

          {shared && (
            <p className="rounded-2xl bg-good/10 px-3 py-2.5 text-center text-xs font-semibold text-good">
              Image ready. Saved to your device or passed to your share sheet.
            </p>
          )}

          {error && (
            <p role="alert" className="rounded-2xl bg-bad/10 px-3 py-2.5 text-center text-xs font-semibold text-bad">
              {error}
            </p>
          )}

          <p className="px-2 text-center text-[11px] leading-relaxed text-muted">
            The image is rendered on your device. Nothing is uploaded, and no account is involved.
          </p>
        </div>
      )}
    </div>
  );
}
