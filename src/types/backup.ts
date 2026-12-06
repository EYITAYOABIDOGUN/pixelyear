import type { Entry, Log, Settings } from './models';

export const BACKUP_VERSION = 1;

export interface BackupPhoto {
  id: string;
  mime: string;
  data: string;
  width: number;
  height: number;
  bytes: number;
  createdAt: string;
}

export interface BackupEntry extends Omit<Entry, 'photos'> {
  photos: BackupPhoto[];
}

export interface BackupFile {
  app: 'PixelYear';
  version: number;
  exportedAt: string;
  logs: Log[];
  entries: BackupEntry[];
  settings?: Settings;
}

export interface ImportSummary {
  logsAdded: number;
  logsMerged: number;
  entriesAdded: number;
  entriesUpdated: number;
  orphansSkipped: number;
  photosRestored: number;
}
