import { beforeEach, describe, expect, it } from 'vitest';
import type { BackupFile } from '../src/types/backup';
import type { Entry, Log } from '../src/types/models';
import { clearAllData, exportBackup, importBackup } from '../src/db/backup.repo';
import { db } from '../src/db/db';
import { BackupError, parseBackup } from '../src/utils/backup';

const log: Log = {
  id: 'log-1',
  name: 'Mood',
  type: 'mood',
  icon: 'smile',
  levels: [
    { label: 'Low', color: '#E89AA6', value: 1 },
    { label: 'Good', color: '#7BC6A2', value: 5 },
  ],
  createdAt: '2026-01-01T10:00:00.000Z',
  archived: false,
  order: 0,
};

const entry: Entry = {
  id: 'entry-1',
  logId: 'log-1',
  date: '2026-02-14',
  value: 5,
  note: 'A good, quiet day',
  tags: ['calm'],
  photos: [],
  createdAt: '2026-02-14T10:00:00.000Z',
  updatedAt: '2026-02-14T10:00:00.000Z',
};

function validBackup(overrides: Partial<BackupFile> = {}): BackupFile {
  return {
    app: 'PixelYear',
    version: 1,
    exportedAt: '2026-02-15T10:00:00.000Z',
    logs: [log],
    entries: [{ ...entry, photos: [] }],
    ...overrides,
  };
}

beforeEach(async () => {
  await Promise.all([db.entries.clear(), db.logs.clear(), db.settings.clear()]);
});

describe('backup validation', () => {
  it('accepts a well-formed backup', () => {
    const parsed = parseBackup(JSON.stringify(validBackup()));
    expect(parsed.logs).toHaveLength(1);
    expect(parsed.entries[0]?.date).toBe('2026-02-14');
  });

  it('rejects broken JSON with a readable error', () => {
    expect(() => parseBackup('{nope')).toThrow(BackupError);
    expect(() => parseBackup('{nope')).toThrow(/not valid JSON/i);
  });

  it('rejects files from other apps and newer versions', () => {
    expect(() => parseBackup(JSON.stringify(validBackup({ app: 'OtherApp' as never })))).toThrow(/not created by PixelYear/i);
    expect(() => parseBackup(JSON.stringify(validBackup({ version: 99 })))).toThrow(/newer version/i);
  });

  it('rejects invalid dates and orphan entries before writing', () => {
    const badDate = validBackup({ entries: [{ ...entry, date: '2026-02-30', photos: [] }] });
    expect(() => parseBackup(JSON.stringify(badDate))).toThrow(/invalid date/i);

    const orphan = validBackup({ entries: [{ ...entry, logId: 'missing', photos: [] }] });
    expect(() => parseBackup(JSON.stringify(orphan))).toThrow(/missing from the file/i);
  });

  it('rejects duplicate log ids', () => {
    const duplicate = validBackup({ logs: [log, { ...log }] });
    expect(() => parseBackup(JSON.stringify(duplicate))).toThrow(/duplicate log ids/i);
  });
});

describe('backup round trip', () => {
  it('exports and restores logs, entries, notes, tags and photos', async () => {
    const blob = new Blob([new Uint8Array([1, 2, 3, 4])], { type: 'image/jpeg' });
    await db.logs.add(log);
    await db.entries.add({
      ...entry,
      photos: [{ id: 'photo-1', blob, width: 10, height: 10, bytes: 4, createdAt: entry.createdAt }],
    });

    const backup = await exportBackup();
    expect(backup.entries[0]?.photos[0]?.data).toBeTruthy();

    await clearAllData();
    expect(await db.entries.count()).toBe(0);
    expect(await db.logs.count()).toBe(0);

    const summary = await importBackup(parseBackup(JSON.stringify(backup)), 'replace');
    expect(summary.logsAdded).toBe(1);
    expect(summary.entriesAdded).toBe(1);
    expect(summary.photosRestored).toBe(1);

    const restored = await db.entries.get('entry-1');
    expect(restored?.note).toBe('A good, quiet day');
    expect(restored?.tags).toEqual(['calm']);
    expect(restored?.value).toBe(5);
    expect(restored?.photos[0]?.blob.size).toBe(4);
    expect(restored?.photos[0]?.blob.type).toBe('image/jpeg');
  });

  it('merge is idempotent and never duplicates a log/day entry', async () => {
    await db.logs.add(log);
    await db.entries.add({ ...entry });
    const backup = parseBackup(JSON.stringify(await exportBackup()));

    const first = await importBackup(backup, 'merge');
    expect(first.entriesAdded).toBe(0);
    expect(await db.entries.count()).toBe(1);

    const second = await importBackup(backup, 'merge');
    expect(second.entriesAdded).toBe(0);
    expect(second.entriesUpdated).toBe(0);
    expect(await db.entries.count()).toBe(1);
  });

  it('keeps the newest copy when a backup has duplicate log/day rows', async () => {
    const backup: BackupFile = validBackup({
      entries: [
        { ...entry, value: 1, updatedAt: '2026-02-14T09:00:00.000Z', photos: [] },
        { ...entry, value: 5, updatedAt: '2026-02-14T11:00:00.000Z', photos: [] },
      ],
    });

    await importBackup(parseBackup(JSON.stringify(backup)), 'replace');
    const rows = await db.entries.toArray();
    expect(rows).toHaveLength(1);
    expect(rows[0]?.value).toBe(5);
  });

  it('rejects an import atomically when validation fails', async () => {
    await db.logs.add(log);
    await db.entries.add({ ...entry });

    expect(() => parseBackup('{"app":"PixelYear","version":1,"logs":[],"entries":"bad"}')).toThrow();
    expect(await db.logs.count()).toBe(1);
    expect(await db.entries.count()).toBe(1);
  });
});
