import type { Entry, Log } from '../types/models';

export function logColor(log: Pick<Log, 'levels' | 'type'>): string {
  if (log.levels.length === 0) return '#6E63EF';
  // Two-state logs read better with their positive colour, not their "off" grey.
  const index = log.levels.length === 2 ? 0 : log.levels.length - 1;
  return log.levels[index]?.color ?? '#6E63EF';
}

/** Resolves the fill colour for a day cell, or null when the day is empty. */
export function entryColor(log: Log, entry: Entry | undefined): string | null {
  if (!entry) return null;

  if (log.type === 'number') {
    const numeric = typeof entry.value === 'number' ? entry.value : Number(entry.value);
    if (!Number.isFinite(numeric)) return 'rgb(var(--accent) / 0.5)';
    const goal = log.goal && log.goal > 0 ? log.goal : Math.max(numeric, 1);
    const ratio = Math.min(1, Math.max(0.1, numeric / goal));
    return `rgb(var(--accent) / ${(0.18 + ratio * 0.72).toFixed(3)})`;
  }

  if (log.type === 'text') {
    const text = typeof entry.value === 'string' ? entry.value : '';
    return text.trim() ? 'rgb(var(--accent) / 0.55)' : null;
  }

  if (log.type === 'multi_choice') {
    const values = Array.isArray(entry.value) ? entry.value.map(String) : [];
    const first = log.levels.find((level) => values.includes(String(level.value)));
    return first?.color ?? null;
  }

  const match = log.levels.find((level) => String(level.value) === String(entry.value));
  return match?.color ?? null;
}

export function entrySummary(log: Log, entry: Entry | undefined): string {
  if (!entry) return '';

  if (log.type === 'number') {
    const value = typeof entry.value === 'number' ? entry.value : Number(entry.value);
    return `${Number.isFinite(value) ? value : '—'}${log.unit ? ` ${log.unit}` : ''}`.trim();
  }

  if (log.type === 'text') {
    const text = typeof entry.value === 'string' ? entry.value.trim() : '';
    return text.length > 40 ? `${text.slice(0, 40)}…` : text;
  }

  if (log.type === 'multi_choice') {
    return Array.isArray(entry.value) ? entry.value.join(', ') : '';
  }

  const match = log.levels.find((level) => String(level.value) === String(entry.value));
  return match?.label ?? String(entry.value);
}
