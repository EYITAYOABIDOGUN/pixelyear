import type { Entry, Level, Log } from '../types/models';
import { daysInMonth, daysInYear, parseKey, todayKey } from './dates';
import { computeStreaks } from './streaks';

export interface DayValue {
  date: string;
  value: number;
}

export interface LabeledDay extends DayValue {
  label: string;
}

export interface LevelCount {
  level: Level;
  count: number;
}

export interface MonthPoint {
  month: number;
  label: string;
  avg: number | null;
  count: number;
}

export interface WeekdayPoint {
  weekday: number;
  label: string;
  avg: number | null;
  count: number;
}

export interface LogStats {
  entryCount: number;
  coverage: number;
  average: number | null;
  total: number | null;
  goalMet: number;
  goalRate: number | null;
  best: LabeledDay | null;
  worst: LabeledDay | null;
  modeLabel: string;
  modeCount: number;
  currentStreak: number;
  longestStreak: number;
  levelCounts: LevelCount[];
  months: MonthPoint[];
  weekdays: WeekdayPoint[];
}

export const WEEKDAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;
export const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;

/** Numeric representation used for trends and averages. */
export function numericEntryValue(log: Log, entry: Entry): number | null {
  if (log.type === 'number') {
    const value = typeof entry.value === 'number' ? entry.value : Number(entry.value);
    return Number.isFinite(value) ? value : null;
  }

  if (log.type === 'rating' || log.type === 'mood' || log.type === 'yes_no') {
    const index = log.levels.findIndex((level) => String(level.value) === String(entry.value));
    if (index < 0) return null;
    const level = log.levels[index];
    return level && typeof level.value === 'number' ? level.value : index + 1;
  }

  return null;
}

export function valueLabel(log: Log, entry: Entry | undefined): string {
  if (!entry) return '';
  if (log.type === 'number') {
    const value = numericEntryValue(log, entry);
    return value === null ? '—' : `${formatNumber(value)}${log.unit ? ` ${log.unit}` : ''}`;
  }
  if (log.type === 'text') return typeof entry.value === 'string' ? entry.value : '';
  if (log.type === 'multi_choice') {
    return Array.isArray(entry.value) ? entry.value.join(', ') : String(entry.value);
  }
  const level = log.levels.find((item) => String(item.value) === String(entry.value));
  return level?.label ?? String(entry.value);
}

export function formatNumber(value: number): string {
  if (!Number.isFinite(value)) return '—';
  if (Number.isInteger(value)) return String(value);
  return value.toFixed(1).replace(/\.0$/, '');
}

export function numericSeries(log: Log, entries: Iterable<Entry>): DayValue[] {
  const points: DayValue[] = [];
  for (const entry of entries) {
    const value = numericEntryValue(log, entry);
    if (value !== null) points.push({ date: entry.date, value });
  }
  return points.sort((a, b) => a.date.localeCompare(b.date));
}

export function analyzeLog(log: Log, entries: Entry[], year: number): LogStats {
  const inYear = entries.filter((entry) => entry.date.startsWith(`${year}-`));
  const series = numericSeries(log, inYear);
  const values = series.map((point) => point.value);
  const sum = values.reduce((total, value) => total + value, 0);
  const average = values.length > 0 ? sum / values.length : null;

  const bestPoint = series.reduce<DayValue | null>((best, point) => (!best || point.value > best.value ? point : best), null);
  const worstPoint = series.reduce<DayValue | null>((worst, point) => (!worst || point.value < worst.value ? point : worst), null);
  const entryByDate = new Map(inYear.map((entry) => [entry.date, entry]));

  const toLabeled = (point: DayValue | null): LabeledDay | null => {
    if (!point) return null;
    const entry = entryByDate.get(point.date);
    return { ...point, label: entry ? valueLabel(log, entry) : formatNumber(point.value) };
  };

  const levelCounts = log.levels.map((level) => ({
    level,
    count: inYear.filter((entry) => {
      if (log.type === 'multi_choice') {
        return Array.isArray(entry.value) && entry.value.map(String).includes(String(level.value));
      }
      return String(entry.value) === String(level.value);
    }).length,
  }));

  let modeLabel = '—';
  let modeCount = 0;
  if (levelCounts.length > 0 && levelCounts.some((item) => item.count > 0)) {
    const top = levelCounts.reduce((best, item) => (item.count > best.count ? item : best), levelCounts[0]!);
    modeLabel = top.level.label;
    modeCount = top.count;
  } else if (log.type === 'number' && series.length > 0) {
    const counts = new Map<string, number>();
    for (const point of series) {
      const key = formatNumber(point.value);
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    const [label, count] = Array.from(counts.entries()).sort((a, b) => b[1] - a[1])[0] ?? ['—', 0];
    modeLabel = `${label}${log.unit ? ` ${log.unit}` : ''}`;
    modeCount = count;
  } else if (log.type === 'text' && inYear.length > 0) {
    modeLabel = inYear.length === 1 ? '1 note' : `${inYear.length} notes`;
    modeCount = inYear.length;
  }

  const streaks = computeStreaks(
    inYear.map((entry) => entry.date),
    todayKey(),
  );
  const currentYear = new Date().getFullYear();
  const currentStreak = year === currentYear ? streaks.current : 0;

  const months: MonthPoint[] = Array.from({ length: 12 }, (_, month) => {
    const monthValues = series.filter((point) => parseKey(point.date).getMonth() === month).map((point) => point.value);
    return {
      month,
      label: MONTH_LABELS[month] ?? '',
      avg: monthValues.length > 0 ? monthValues.reduce((a, b) => a + b, 0) / monthValues.length : null,
      count: inYear.filter((entry) => parseKey(entry.date).getMonth() === month).length,
    };
  });

  const weekdays: WeekdayPoint[] = Array.from({ length: 7 }, (_, weekday) => {
    const dayValues = series.filter((point) => parseKey(point.date).getDay() === weekday).map((point) => point.value);
    return {
      weekday,
      label: WEEKDAY_NAMES[weekday] ?? '',
      avg: dayValues.length > 0 ? dayValues.reduce((a, b) => a + b, 0) / dayValues.length : null,
      count: dayValues.length,
    };
  });

  const goalMet = log.goal && log.goal > 0 ? values.filter((value) => value >= log.goal!).length : 0;
  const totalDays = daysInYear(year);

  return {
    entryCount: inYear.length,
    coverage: Math.round((inYear.length / totalDays) * 100),
    average,
    total: log.type === 'number' && values.length > 0 ? sum : null,
    goalMet,
    goalRate: log.goal && log.goal > 0 ? Math.round((goalMet / totalDays) * 100) : null,
    best: toLabeled(bestPoint),
    worst: toLabeled(worstPoint),
    modeLabel,
    modeCount,
    currentStreak,
    longestStreak: streaks.longest,
    levelCounts,
    months,
    weekdays,
  };
}

export interface ComparePoint {
  date: string;
  a: number;
  b: number;
}

export function compareSeries(logA: Log, entriesA: Entry[], logB: Log, entriesB: Entry[]): ComparePoint[] {
  const seriesA = new Map(numericSeries(logA, entriesA).map((point) => [point.date, point.value]));
  const seriesB = new Map(numericSeries(logB, entriesB).map((point) => [point.date, point.value]));
  const points: ComparePoint[] = [];
  for (const [date, a] of seriesA) {
    const b = seriesB.get(date);
    if (b !== undefined) points.push({ date, a, b });
  }
  return points.sort((left, right) => left.date.localeCompare(right.date));
}

/** Pearson r, shown only when there are enough shared days to mean anything. */
export function correlation(points: ComparePoint[]): number | null {
  if (points.length < 5) return null;
  const n = points.length;
  const meanA = points.reduce((sum, point) => sum + point.a, 0) / n;
  const meanB = points.reduce((sum, point) => sum + point.b, 0) / n;
  let numerator = 0;
  let varianceA = 0;
  let varianceB = 0;
  for (const point of points) {
    const da = point.a - meanA;
    const db = point.b - meanB;
    numerator += da * db;
    varianceA += da * da;
    varianceB += db * db;
  }
  const denominator = Math.sqrt(varianceA * varianceB);
  return denominator === 0 ? null : numerator / denominator;
}

export function monthEntryCount(entries: Entry[], year: number, month: number): number {
  return entries.filter((entry) => {
    const date = parseKey(entry.date);
    return date.getFullYear() === year && date.getMonth() === month;
  }).length;
}

export function monthCompletion(entries: Entry[], year: number, month: number): number {
  const total = daysInMonth(year, month);
  return total > 0 ? Math.round((monthEntryCount(entries, year, month) / total) * 100) : 0;
}
