import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ChartFrame,
  CompareChart,
  CompareLegend,
  DistributionBar,
  DonutChart,
  PeriodBars,
  TrendChart,
} from '../components/charts/Charts';
import { PageHeader } from '../components/layout/PageHeader';
import { LogIcon } from '../components/logs/LogIcon';
import { StatTile } from '../components/stats/StatTile';
import { Button, IconButton } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { Icon } from '../components/ui/Icon';
import { useActiveLogs } from '../hooks/useLogs';
import { useSettings } from '../hooks/useSettings';
import { useYearEntries } from '../hooks/useYearEntries';
import { logColor } from '../utils/entryColor';
import { formatMediumDate, todayKey } from '../utils/dates';
import {
  analyzeLog,
  compareSeries,
  correlation,
  formatNumber,
  numericSeries,
  type MonthPoint,
  type WeekdayPoint,
} from '../utils/stats';

function weekdayInsight(points: WeekdayPoint[], countOnly: boolean): string | null {
  const filled = points.filter((point) => point.count > 0);
  if (filled.length < 2) return null;
  const metric = (point: WeekdayPoint) => (countOnly ? point.count : point.avg ?? 0);
  const sorted = [...filled].sort((a, b) => metric(a) - metric(b));
  const low = sorted[0];
  const high = sorted[sorted.length - 1];
  if (!low || !high) return null;
  const lowValue = countOnly ? `${low.count} days` : `an average of ${formatNumber(metric(low))}`;
  const highValue = countOnly ? `${high.count} days` : `an average of ${formatNumber(metric(high))}`;
  return `${low.label}s are your lowest (${lowValue}); ${high.label}s are highest (${highValue}).`;
}

function monthInsight(points: MonthPoint[], countOnly: boolean): string | null {
  const filled = points.filter((point) => point.count > 0);
  if (filled.length < 2) return null;
  const metric = (point: MonthPoint) => (countOnly ? point.count : point.avg ?? 0);
  const sorted = [...filled].sort((a, b) => metric(a) - metric(b));
  const low = sorted[0];
  const high = sorted[sorted.length - 1];
  if (!low || !high) return null;
  const lowValue = countOnly ? `${low.count} days` : `an average of ${formatNumber(metric(low))}`;
  const highValue = countOnly ? `${high.count} days` : `an average of ${formatNumber(metric(high))}`;
  return `${low.label} was quietest (${lowValue}); ${high.label} was strongest (${highValue}).`;
}

function correlationWords(value: number | null): string {
  if (value === null) return 'Add at least five shared days to see a correlation.';
  const strength = Math.abs(value);
  const direction = value >= 0 ? 'moves together' : 'moves in the opposite direction';
  if (strength < 0.2) return `r = ${value.toFixed(2)} · barely any link so far.`;
  if (strength < 0.45) return `r = ${value.toFixed(2)} · a loose link: one tends to ${direction} with the other.`;
  if (strength < 0.7) return `r = ${value.toFixed(2)} · a moderate link: one tends to ${direction} with the other.`;
  return `r = ${value.toFixed(2)} · a strong link: one tends to ${direction} with the other.`;
}

export function StatsPage() {
  const [params] = useSearchParams();
  const settings = useSettings();
  const logs = useActiveLogs();
  const [logId, setLogId] = useState(() => params.get('log') ?? '');
  const [year, setYear] = useState(new Date().getFullYear());
  const [compareId, setCompareId] = useState('');
  const [showCompare, setShowCompare] = useState(false);

  const log = logs?.find((item) => item.id === logId) ?? logs?.[0];
  const entries = useYearEntries(log?.id, year);

  const compareLog = showCompare ? logs?.find((item) => item.id === compareId) : undefined;
  const compareEntries = useYearEntries(compareLog?.id, year);

  const stats = useMemo(() => {
    if (!log || !entries) return null;
    return analyzeLog(log, Array.from(entries.values()), year);
  }, [entries, log, year]);

  const accent = settings?.accent ?? '#6E63EF';
  const color = log ? logColor(log) : accent;
  const compareColor = compareLog ? logColor(compareLog) : '#E2695E';

  const numeric = useMemo(() => {
    if (!log || !entries) return [];
    return numericSeries(log, entries.values());
  }, [entries, log]);

  const slices = useMemo(
    () =>
      stats?.levelCounts
        .filter((item) => item.count > 0)
        .map((item) => ({ name: item.level.label, value: item.count, color: item.level.color })) ?? [],
    [stats],
  );

  const comparison = useMemo(() => {
    if (!log || !entries || !compareLog || !compareEntries) return [];
    return compareSeries(log, Array.from(entries.values()), compareLog, Array.from(compareEntries.values()));
  }, [compareEntries, compareLog, entries, log]);

  const recentNotes = useMemo(
    () =>
      entries
        ? Array.from(entries.values())
            .filter((entry) => (entry.note ?? '').trim() !== '')
            .sort((a, b) => b.date.localeCompare(a.date))
            .slice(0, 6)
        : [],
    [entries],
  );

  const isNumeric = log?.type === 'rating' || log?.type === 'mood' || log?.type === 'yes_no' || log?.type === 'number';
  const countOnly = !isNumeric;
  const weekdayData = useMemo(() => {
    if (!stats) return [];
    const start = settings?.weekStartsOn ?? 1;
    return [...stats.weekdays]
      .sort((a, b) => ((a.weekday - start + 7) % 7) - ((b.weekday - start + 7) % 7))
      .map((point) => ({ label: point.label.slice(0, 3), value: countOnly ? point.count : point.avg, count: point.count }));
  }, [countOnly, settings?.weekStartsOn, stats]);

  const monthData = useMemo(
    () =>
      stats?.months.map((point) => ({
        label: point.label,
        value: countOnly ? point.count : point.avg,
        count: point.count,
      })) ?? [],
    [countOnly, stats],
  );

  const currentYear = new Date().getFullYear();

  return (
    <div>
      <PageHeader
        title="Insights"
        subtitle="Patterns, not scores."
        actions={
          <Link
            to={`/review?year=${year}`}
            className="inline-flex min-h-11 items-center gap-2 rounded-2xl bg-raised px-3.5 text-xs font-bold text-ink transition hover:bg-line/70"
          >
            <Icon name="sparkle" size={15} />
            Review
          </Link>
        }
      />

      <section className="rounded-3xl bg-surface p-3 shadow-soft ring-1 ring-line/60">
        <div className="flex items-center gap-2">
          {log && <LogIcon log={log} size="sm" />}
          <select
            aria-label="Choose a log"
            value={log?.id ?? ''}
            onChange={(event) => setLogId(event.target.value)}
            className="h-11 min-w-0 flex-1 rounded-xl bg-raised px-3 text-sm font-bold text-ink outline-none ring-accent focus:ring-2"
          >
            {(logs ?? []).map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
          <div className="flex items-center">
            <IconButton label="Previous year" onClick={() => setYear((value) => value - 1)} disabled={year <= 1900}>
              <Icon name="chevronLeft" size={18} />
            </IconButton>
            <span className="min-w-[3.4rem] text-center text-sm font-extrabold tabular-nums">{year}</span>
            <IconButton label="Next year" onClick={() => setYear((value) => value + 1)} disabled={year >= currentYear}>
              <Icon name="chevronRight" size={18} />
            </IconButton>
          </div>
        </div>
      </section>

      {!logs && <div className="mt-4 h-40 animate-pulse rounded-3xl bg-surface" />}

      {logs && logs.length === 0 && (
        <div className="mt-4">
          <EmptyState icon="chart" title="No logs to analyse yet" description="Create a log and colour a few days. Insights build themselves from your entries.">
            <Link to="/logs" className="w-full">
              <Button fullWidth>Add a log</Button>
            </Link>
          </EmptyState>
        </div>
      )}

      {logs && logs.length > 0 && log && !entries && <div className="mt-4 h-64 animate-pulse rounded-3xl bg-surface" />}

      {logs && logs.length > 0 && log && entries && stats && stats.entryCount === 0 && (
        <div className="mt-4">
          <EmptyState
            icon="chart"
            title={`No ${year} entries yet`}
            description={`Nothing logged for “${log.name}” in ${year}. Switch years, or tap a square to start this year's story.`}
          >
            <Link to="/" className="w-full">
              <Button fullWidth>Open the grid</Button>
            </Link>
          </EmptyState>
        </div>
      )}

      {log && entries && stats && stats.entryCount > 0 && (
        <div className="mt-4 space-y-4">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <StatTile
              label="Current streak"
              value={stats.currentStreak > 0 ? `${stats.currentStreak}d` : '—'}
              hint={stats.currentStreak > 0 ? 'including today or yesterday' : 'log today to start'}
              tone="accent"
              icon={<Icon name="sparkle" size={12} />}
            />
            <StatTile label="Longest streak" value={`${stats.longestStreak}d`} hint="consecutive logged days" />
            <StatTile label="Coverage" value={`${stats.coverage}%`} hint={`${stats.entryCount} days in ${year}`} />
            {isNumeric ? (
              <StatTile
                label="Average"
                value={stats.average !== null ? `${formatNumber(stats.average)}${log.unit ? ` ${log.unit}` : ''}` : '—'}
                hint={stats.modeCount > 0 ? `most common: ${stats.modeLabel}` : 'all entries'}
              />
            ) : (
              <StatTile label="Most common" value={stats.modeLabel} hint={stats.modeCount > 0 ? `${stats.modeCount} days` : 'no values yet'} />
            )}
          </div>

          {isNumeric && (
            <div className="grid grid-cols-2 gap-2">
              <StatTile
                label="Best day"
                value={stats.best?.label ?? '—'}
                hint={stats.best ? formatMediumDate(stats.best.date) : undefined}
                tone="good"
              />
              <StatTile
                label="Hardest day"
                value={stats.worst?.label ?? '—'}
                hint={stats.worst ? formatMediumDate(stats.worst.date) : undefined}
              />
            </div>
          )}

          {log.goal && stats.goalRate !== null && (
            <div className="rounded-2xl bg-surface p-4 ring-1 ring-line/60">
              <div className="flex items-center justify-between text-xs font-bold">
                <span>Goal days · {log.goal}{log.unit ? ` ${log.unit}` : ''}</span>
                <span className="tabular-nums text-accent">{stats.goalMet} days · {stats.goalRate}% of the year</span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-raised">
                <div className="h-full rounded-full bg-accent" style={{ width: `${Math.min(100, stats.goalRate)}%` }} />
              </div>
            </div>
          )}

          {isNumeric && numeric.length > 1 && (
            <ChartFrame
              title="Through the year"
              description="Each dot is a logged day; the dashed line is your target when one is set."
            >
              <TrendChart points={numeric} color={color} unit={log.unit} goal={log.goal} />
            </ChartFrame>
          )}

          {slices.length > 0 && (
            <div className="grid gap-4 sm:grid-cols-2">
              <ChartFrame title="How often each level" description="Counted from the days you logged.">
                <DistributionBar data={slices} />
              </ChartFrame>
              <ChartFrame title="Share of the year" description="A donut of the same days.">
                <DonutChart data={slices} centerLabel="logged" centerValue={String(stats.entryCount)} />
              </ChartFrame>
            </div>
          )}

          {log.type === 'number' && log.goal ? (
            <ChartFrame title="Goal balance" description={`Days at or above ${log.goal}${log.unit ? ` ${log.unit}` : ''}.`}>
              <DonutChart
                data={[
                  { name: 'Goal met', value: stats.goalMet, color: '#63AC66' },
                  { name: 'Logged, below goal', value: Math.max(0, stats.entryCount - stats.goalMet), color: '#D7D8E2' },
                ]}
                centerLabel="goal days"
                centerValue={String(stats.goalMet)}
              />
            </ChartFrame>
          ) : null}

          {log.type === 'text' && recentNotes.length > 0 && (
            <section className="rounded-3xl bg-surface p-4 shadow-soft ring-1 ring-line/60">
              <h2 className="text-sm font-extrabold">Recent notes</h2>
              <div className="mt-3 space-y-2">
                {recentNotes.map((entry) => (
                  <div key={entry.id} className="rounded-2xl bg-raised/70 p-3">
                    <p className="text-[10px] font-extrabold uppercase tracking-wide text-muted">{formatMediumDate(entry.date)}</p>
                    <p className="mt-1 line-clamp-3 text-xs leading-relaxed">{entry.note}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          <ChartFrame
            title={countOnly ? 'Days logged each month' : 'Month by month'}
            description={
              countOnly
                ? 'Where your attention landed.'
                : 'Averages per month. Empty months have no numeric entries.'
            }
          >
            <PeriodBars data={monthData} color={color} unit={countOnly ? undefined : log.unit} />
          </ChartFrame>

          <ChartFrame
            title={countOnly ? 'Days logged by weekday' : 'Weekday rhythm'}
            description={countOnly ? 'Which days you tend to record.' : 'Averages by day of the week.'}
          >
            <PeriodBars data={weekdayData} color={color} unit={countOnly ? undefined : log.unit} />
          </ChartFrame>

          {(() => {
            const weekday = weekdayInsight(stats.weekdays, countOnly);
            const month = monthInsight(stats.months, countOnly);
            if (!weekday && !month) return null;
            return (
              <section className="rounded-3xl bg-accent/10 p-4 ring-1 ring-accent/20">
                <div className="flex items-center gap-2 text-accent">
                  <Icon name="sparkle" size={16} />
                  <h2 className="text-xs font-extrabold uppercase tracking-wide">Pattern notes</h2>
                </div>
                <div className="mt-2 space-y-2 text-sm leading-relaxed">
                  {weekday && <p>{weekday}</p>}
                  {month && <p>{month}</p>}
                  <p className="text-xs text-muted">Observations, not verdicts. Small samples can look dramatic.</p>
                </div>
              </section>
            );
          })()}

          <section className="rounded-3xl bg-surface p-4 shadow-soft ring-1 ring-line/60">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-extrabold">Compare two logs</h2>
                <p className="mt-0.5 text-[11px] leading-relaxed text-muted">Only days logged in both logs are compared.</p>
              </div>
              <Button variant="secondary" className="min-h-10 px-3 text-xs" onClick={() => setShowCompare((value) => !value)}>
                {showCompare ? 'Hide' : 'Compare'}
              </Button>
            </div>

            {showCompare && (
              <div className="mt-4">
                <select
                  value={compareId}
                  onChange={(event) => setCompareId(event.target.value)}
                  aria-label="Choose a second log"
                  className="h-11 w-full rounded-xl bg-raised px-3 text-sm font-bold text-ink outline-none ring-accent focus:ring-2"
                >
                  <option value="">Choose a second log…</option>
                  {(logs ?? [])
                    .filter((item) => item.id !== log.id)
                    .map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name}
                      </option>
                    ))}
                </select>

                {compareLog && comparison.length > 1 && (
                  <div className="mt-3">
                    <div className="h-56">
                      <CompareChart
                        data={comparison}
                        nameA={log.name}
                        nameB={compareLog.name}
                        colorA={color}
                        colorB={compareColor}
                      />
                    </div>
                    <CompareLegend
                      items={[
                        { name: log.name, color },
                        { name: compareLog.name, color: compareColor },
                      ]}
                    />
                    <p className="mt-2 text-center text-[11px] leading-relaxed text-muted">
                      {comparison.length} shared days · {correlationWords(correlation(comparison))}
                    </p>
                  </div>
                )}

                {compareLog && comparison.length <= 1 && (
                  <p className="mt-3 rounded-2xl bg-raised/70 px-3 py-2.5 text-xs leading-relaxed text-muted">
                    Not enough shared days yet. Log both {log.name} and {compareLog.name} on the same day a few times.
                  </p>
                )}
              </div>
            )}
          </section>

          <Link to={`/review?year=${year}`} className="block">
            <div className="flex items-center gap-3 rounded-3xl bg-gradient-to-br from-accent/15 to-accent/5 p-4 ring-1 ring-accent/20 transition hover:ring-accent/40">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-accent/15 text-accent">
                <Icon name="sparkle" size={20} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-extrabold">Your {year} in review</p>
                <p className="text-[11px] text-muted">A calm summary you can export as an image.</p>
              </div>
              <Icon name="chevronRight" size={17} className="text-muted" />
            </div>
          </Link>

          <p className="px-1 pb-2 text-center text-[11px] leading-relaxed text-muted">
            Today is {formatMediumDate(todayKey())}. Stats use your device&apos;s local calendar days.
          </p>
        </div>
      )}
    </div>
  );
}
