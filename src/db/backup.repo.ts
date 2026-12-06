import type { BackupEntry, BackupFile, ImportSummary } from '../types/backup';
import { BACKUP_VERSION } from '../types/backup';
import type { Entry, Photo } from '../types/models';
import { base64ToBlob, blobToBase64 } from '../utils/backup';
import { newId } from '../utils/id';
import { db } from './db';
import { getSettings } from './settings.repo';

export async function exportBackup(): Promise<BackupFile> {
  const [logs, entries, settings] = await Promise.all([
    db.logs.orderBy('order').toArray(),
    db.entries.toArray(),
    getSettings(),
  ]);

  const backupEntries: BackupEntry[] = [];
  for (const entry of entries) {
    const photos = await Promise.all(
      entry.photos.map(async (photo) => ({
        id: photo.id,
        mime: photo.blob.type || 'image/jpeg',
        data: await blobToBase64(photo.blob),
        width: photo.width,
        height: photo.height,
        bytes: photo.bytes,
        createdAt: photo.createdAt,
      })),
    );
    backupEntries.push({ ...entry, photos });
  }

  return {
    app: 'PixelYear',
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    logs: logs.map((log) => ({ ...log })),
    entries: backupEntries,
    settings: { ...settings },
  };
}

function hydratePhotos(entry: BackupEntry): Photo[] {
  return entry.photos.map((photo) => ({
    id: photo.id,
    blob: base64ToBlob(photo.data, photo.mime),
    width: photo.width,
    height: photo.height,
    bytes: photo.bytes,
    createdAt: photo.createdAt,
  }));
}

/**
 * Import runs in one transaction: a failure anywhere leaves the existing year
 * exactly as it was. Duplicate log/day pairs in the file collapse to the newest
 * copy, and the database's unique compound index remains the final guard.
 */
export async function importBackup(file: BackupFile, mode: 'merge' | 'replace'): Promise<ImportSummary> {
  const summary: ImportSummary = {
    logsAdded: 0,
    logsMerged: 0,
    entriesAdded: 0,
    entriesUpdated: 0,
    orphansSkipped: 0,
    photosRestored: 0,
  };

  await db.transaction('rw', db.logs, db.entries, db.settings, async () => {
    if (mode === 'replace') {
      await db.entries.clear();
      await db.logs.clear();
    }

    const existingLogIds = new Set((await db.logs.toArray()).map((log) => log.id));

    for (const log of file.logs) {
      if (existingLogIds.has(log.id)) {
        summary.logsMerged += 1;
        continue;
      }
      await db.logs.add(log);
      existingLogIds.add(log.id);
      summary.logsAdded += 1;
    }

    const byDay = new Map<string, BackupEntry>();
    for (const entry of file.entries) {
      const key = `${entry.logId}|${entry.date}`;
      const previous = byDay.get(key);
      if (!previous || entry.updatedAt >= previous.updatedAt) byDay.set(key, entry);
    }

    for (const backupEntry of byDay.values()) {
      if (!existingLogIds.has(backupEntry.logId)) {
        summary.orphansSkipped += 1;
        continue;
      }

      const photos = hydratePhotos(backupEntry);
      summary.photosRestored += photos.length;

      const existing = await db.entries.where('[logId+date]').equals([backupEntry.logId, backupEntry.date]).first();
      const now = new Date().toISOString();

      if (existing) {
        if (mode === 'replace' || backupEntry.updatedAt > existing.updatedAt) {
          const entry: Entry = {
            ...existing,
            value: backupEntry.value,
            note: backupEntry.note,
            tags: backupEntry.tags,
            photos,
            updatedAt: backupEntry.updatedAt || now,
          };
          await db.entries.put(entry);
          summary.entriesUpdated += 1;
        }
        continue;
      }

      const idTaken = await db.entries.get(backupEntry.id);
      const entry: Entry = {
        id: idTaken ? newId() : backupEntry.id,
        logId: backupEntry.logId,
        date: backupEntry.date,
        value: backupEntry.value,
        note: backupEntry.note,
        tags: backupEntry.tags,
        photos,
        createdAt: backupEntry.createdAt || now,
        updatedAt: backupEntry.updatedAt || now,
      };
      await db.entries.add(entry);
      summary.entriesAdded += 1;
    }

    if (mode === 'replace' && file.settings) {
      await db.settings.put({ ...file.settings, id: 'app', onboarded: true });
    } else if (mode === 'replace') {
      const current = await getSettings();
      await db.settings.put({ ...current, onboarded: true });
    }
  });

  return summary;
}

export async function clearAllData(): Promise<void> {
  await db.transaction('rw', db.logs, db.entries, db.settings, async () => {
    await db.entries.clear();
    await db.logs.clear();
    await db.settings.clear();
  });
}
