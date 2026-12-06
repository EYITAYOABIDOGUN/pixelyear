import { describe, expect, it } from 'vitest';
import type { Entry, Log } from '../src/types/models';
import { csvFileName, entriesToCsv } from '../src/utils/csv';

const log: Log = {
  id: 'log-1',
  name: 'Rate my day',
  type: 'rating',
  icon: 'star',
  levels: [
    { label: 'Rough', color: '#E89AA6', value: 1 },
    { label: 'Great', color: '#7BC6A2', value: 5 },
  ],
  createdAt: '2026-01-01T10:00:00.000Z',
  archived: false,
  order: 0,
};

function entry(overrides: Partial<Entry>): Entry {
  return {
    id: 'entry',
    logId: 'log-1',
    date: '2026-01-01',
    value: 5,
    tags: [],
    photos: [],
    createdAt: '2026-01-01T10:00:00.000Z',
    updatedAt: '2026-01-01T10:00:00.000Z',
    ...overrides,
  };
}

describe('CSV export', () => {
  it('starts with a UTF-8 BOM and a readable header', () => {
    const csv = entriesToCsv(log, [entry({})]);
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain('Date,Weekday,Value,Label,Note,Tags,Photos');
  });

  it('writes one row per entry, sorted by date', () => {
    const csv = entriesToCsv(log, [
      entry({ id: 'b', date: '2026-01-02', value: 1 }),
      entry({ id: 'a', date: '2026-01-01', value: 5 }),
    ]);
    const lines = csv.trim().split('\r\n');
    expect(lines).toHaveLength(3);
    expect(lines[1]).toContain('2026-01-01');
    expect(lines[1]).toContain('Great');
    expect(lines[2]).toContain('2026-01-02');
    expect(lines[2]).toContain('Rough');
  });

  it('quotes commas, quotes and folds newlines in notes', () => {
    const csv = entriesToCsv(log, [
      entry({ note: 'A day with,a comma and "quotes"\nand a newline', tags: ['calm', 'work'], photos: [{} as never] }),
    ]);
    expect(csv).toContain('"A day with,a comma and ""quotes"" and a newline"');
    expect(csv).toContain('calm; work');
    expect(csv.trim().split('\r\n')).toHaveLength(2);
  });

  it('creates a safe file name', () => {
    expect(csvFileName({ ...log, name: 'Sleep / Mood!' }, 2026)).toBe('pixelyear-sleep-mood-2026.csv');
    expect(csvFileName(log, 'all')).toBe('pixelyear-rate-my-day-all.csv');
  });
});
