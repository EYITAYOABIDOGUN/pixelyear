import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import type { Log } from '../types/models';

export function useActiveLogs(): Log[] | undefined {
  return useLiveQuery(async () => {
    const all = await db.logs.orderBy('order').toArray();
    return all.filter((log) => !log.archived);
  }, []);
}

export function useLog(id: string | undefined): Log | undefined {
  return useLiveQuery(() => (id ? db.logs.get(id) : undefined), [id]);
}
