import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import type { Entry } from '../types/models';

/** Entries for a log between two local day keys, both ends inclusive. */
export function useEntriesRange(logId: string | undefined, from: string, to: string): Map<string, Entry> | undefined {
  return useLiveQuery(async () => {
    if (!logId) return new Map<string, Entry>();
    const rows = await db.entries
      .where('[logId+date]')
      .between([logId, from], [logId, to], true, true)
      .toArray();
    return new Map(rows.map((row) => [row.date, row]));
  }, [logId, from, to]);
}
