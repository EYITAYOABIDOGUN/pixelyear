import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import type { Entry } from '../types/models';

export function useYearEntries(logId: string | undefined, year: number): Map<string, Entry> | undefined {
  return useLiveQuery(async () => {
    if (!logId) return new Map<string, Entry>();
    const rows = await db.entries
      .where('[logId+date]')
      .between([logId, `${year}-01-01`], [logId, `${year}-12-31`], true, true)
      .toArray();
    return new Map(rows.map((row) => [row.date, row]));
  }, [logId, year]);
}
