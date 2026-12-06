import { db } from './db';
import type { Entry, EntryValue, Photo } from '../types/models';
import { newId } from '../utils/id';

export interface EntryInput {
  logId: string;
  date: string;
  value: EntryValue;
  note?: string;
  tags?: string[];
  photos?: Photo[];
}

export async function getEntry(logId: string, date: string): Promise<Entry | undefined> {
  return db.entries.where('[logId+date]').equals([logId, date]).first();
}

export async function upsertEntry(input: EntryInput): Promise<Entry> {
  const now = new Date().toISOString();
  return db.transaction('rw', db.entries, async () => {
    const existing = await db.entries.where('[logId+date]').equals([input.logId, input.date]).first();

    if (existing) {
      const next: Entry = {
        ...existing,
        value: input.value,
        note: input.note !== undefined ? input.note : existing.note,
        tags: input.tags ?? existing.tags,
        photos: input.photos ?? existing.photos,
        updatedAt: now,
      };
      await db.entries.put(next);
      return next;
    }

    const entry: Entry = {
      id: newId(),
      logId: input.logId,
      date: input.date,
      value: input.value,
      note: input.note,
      tags: input.tags ?? [],
      photos: input.photos ?? [],
      createdAt: now,
      updatedAt: now,
    };
    await db.entries.add(entry);
    return entry;
  });
}

export async function deleteEntry(id: string): Promise<Entry | undefined> {
  return db.transaction('rw', db.entries, async () => {
    const entry = await db.entries.get(id);
    if (entry) await db.entries.delete(id);
    return entry;
  });
}

export async function restoreEntry(entry: Entry): Promise<void> {
  await db.entries.put(entry);
}

export async function countEntries(): Promise<number> {
  return db.entries.count();
}

export async function listEntriesForLog(logId: string, year?: number): Promise<Entry[]> {
  if (year) {
    return db.entries
      .where('[logId+date]')
      .between([logId, `${year}-01-01`], [logId, `${year}-12-31`], true, true)
      .toArray();
  }
  return db.entries.where('logId').equals(logId).toArray();
}

export async function listEntriesForYear(year: number): Promise<Entry[]> {
  return db.entries.where('date').between(`${year}-01-01`, `${year}-12-31`, true, true).toArray();
}

export async function listAllEntries(): Promise<Entry[]> {
  return db.entries.orderBy('date').reverse().toArray();
}

export async function listEntriesInRange(from: string, to: string): Promise<Entry[]> {
  return db.entries.where('date').between(from, to, true, true).toArray();
}

export async function updateEntryDetails(id: string, patch: Pick<Partial<Entry>, 'note' | 'tags' | 'photos'>): Promise<void> {
  await db.entries.update(id, { ...patch, updatedAt: new Date().toISOString() });
}
