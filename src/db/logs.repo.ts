import { db } from './db';
import type { IconName } from '../types/icons';
import type { Entry, Level, Log, LogType } from '../types/models';
import { newId } from '../utils/id';

export interface NewLogInput {
  name: string;
  type: LogType;
  icon: IconName;
  levels: Level[];
  unit?: string;
  goal?: number;
  paletteId?: string;
}

export async function createLog(input: NewLogInput): Promise<Log> {
  const last = await db.logs.orderBy('order').last();
  const log: Log = {
    id: newId(),
    name: input.name.trim(),
    type: input.type,
    icon: input.icon,
    levels: input.levels,
    unit: input.unit,
    goal: input.goal,
    paletteId: input.paletteId,
    createdAt: new Date().toISOString(),
    archived: false,
    order: last ? last.order + 1 : 0,
  };
  await db.logs.add(log);
  return log;
}

export type LogPatch = Partial<Pick<Log, 'name' | 'icon' | 'levels' | 'unit' | 'goal' | 'archived' | 'order'>>;

export async function updateLog(id: string, patch: LogPatch): Promise<void> {
  await db.logs.update(id, patch);
}

export async function getLog(id: string): Promise<Log | undefined> {
  return db.logs.get(id);
}

export async function reorderLogs(ids: string[]): Promise<void> {
  await db.transaction('rw', db.logs, async () => {
    await Promise.all(ids.map((id, index) => db.logs.update(id, { order: index })));
  });
}

export interface DeletedLog {
  log: Log;
  entries: Entry[];
}

/** Deleting a log takes its entries too, so undo must put both back. */
export async function deleteLog(id: string): Promise<DeletedLog | undefined> {
  return db.transaction('rw', db.logs, db.entries, async () => {
    const log = await db.logs.get(id);
    if (!log) return undefined;
    const entries = await db.entries.where('logId').equals(id).toArray();
    await db.entries.where('logId').equals(id).delete();
    await db.logs.delete(id);
    return { log, entries };
  });
}

export async function restoreDeletedLog(deleted: DeletedLog): Promise<void> {
  await db.transaction('rw', db.logs, db.entries, async () => {
    await db.logs.put(deleted.log);
    await db.entries.bulkPut(deleted.entries);
  });
}

export async function setArchived(id: string, archived: boolean): Promise<void> {
  await db.logs.update(id, { archived });
}
