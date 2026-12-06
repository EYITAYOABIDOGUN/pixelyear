import Dexie, { type Table } from 'dexie';
import type { Entry, Log, Settings } from '../types/models';

class PixelYearDatabase extends Dexie {
  logs!: Table<Log, string>;
  entries!: Table<Entry, string>;
  settings!: Table<Settings, string>;

  constructor() {
    super('pixelyear');
    this.version(1).stores({
      logs: 'id, order, archived, createdAt',
      // The unique compound index makes "one entry per log per day" a rule of
      // the database, not something the UI has to remember.
      entries: 'id, logId, date, &[logId+date], *tags',
      settings: 'id',
    });
  }
}

export const db = new PixelYearDatabase();
