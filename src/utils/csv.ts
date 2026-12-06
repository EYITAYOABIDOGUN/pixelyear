import type { Entry, Log } from '../types/models';
import { parseKey } from './dates';
import { valueLabel } from './stats';

function escapeCell(value: string): string {
  const text = value.replace(/\r?\n/g, ' ').trim();
  return /[",]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/**
 * A UTF-8 BOM keeps Excel from mangling accents in names and notes. Cells are
 * quoted only when needed, and newlines inside notes become spaces.
 */
export function entriesToCsv(log: Log, entries: Entry[]): string {
  const header = ['Date', 'Weekday', 'Value', 'Label', 'Note', 'Tags', 'Photos'];
  const rows = [...entries]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((entry) => {
      const date = parseKey(entry.date);
      return [
        entry.date,
        date.toLocaleDateString(undefined, { weekday: 'long' }),
        typeof entry.value === 'string' || typeof entry.value === 'number' ? String(entry.value) : JSON.stringify(entry.value),
        valueLabel(log, entry),
        entry.note ?? '',
        entry.tags.join('; '),
        String(entry.photos.length),
      ].map(escapeCell);
    });

  return `\uFEFF${[header, ...rows].map((row) => row.join(',')).join('\r\n')}\r\n`;
}

export function csvFileName(log: Log, year: number | 'all'): string {
  const safe = log.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return `pixelyear-${safe || 'log'}-${year}.csv`;
}
