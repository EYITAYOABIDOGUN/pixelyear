import type { BackupEntry, BackupFile, BackupPhoto } from '../types/backup';
import { BACKUP_VERSION } from '../types/backup';
import type { Entry, Log, Settings } from '../types/models';
import { isDayKey } from './dates';

const LOG_TYPES = new Set(['rating', 'mood', 'number', 'yes_no', 'text', 'multi_choice']);

export class BackupError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'BackupError';
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function validLevel(value: unknown): boolean {
  if (!isRecord(value)) return false;
  return (
    typeof value.label === 'string' &&
    typeof value.color === 'string' &&
    (typeof value.value === 'string' || typeof value.value === 'number')
  );
}

function validateLog(value: unknown, index: number): Log {
  if (!isRecord(value)) throw new BackupError(`Log ${index + 1} is not an object.`);
  if (typeof value.id !== 'string' || value.id.length === 0) throw new BackupError(`Log ${index + 1} has no id.`);
  if (typeof value.name !== 'string' || value.name.trim() === '') throw new BackupError(`Log ${index + 1} has no name.`);
  if (typeof value.type !== 'string' || !LOG_TYPES.has(value.type)) {
    throw new BackupError(`Log "${value.name}" has an unknown type.`);
  }
  if (!Array.isArray(value.levels) || !value.levels.every(validLevel)) {
    throw new BackupError(`Log "${value.name}" has damaged levels.`);
  }
  return {
    id: value.id,
    name: value.name,
    type: value.type as Log['type'],
    icon: (typeof value.icon === 'string' ? value.icon : 'star') as Log['icon'],
    levels: value.levels as Log['levels'],
    unit: typeof value.unit === 'string' ? value.unit : undefined,
    goal: typeof value.goal === 'number' && Number.isFinite(value.goal) ? value.goal : undefined,
    paletteId: typeof value.paletteId === 'string' ? value.paletteId : undefined,
    createdAt: typeof value.createdAt === 'string' ? value.createdAt : new Date().toISOString(),
    archived: value.archived === true,
    order: typeof value.order === 'number' && Number.isFinite(value.order) ? value.order : index,
  };
}

function validatePhoto(value: unknown): BackupPhoto | null {
  if (!isRecord(value)) return null;
  if (typeof value.id !== 'string' || typeof value.data !== 'string') return null;
  return {
    id: value.id,
    mime: typeof value.mime === 'string' ? value.mime : 'image/jpeg',
    data: value.data,
    width: typeof value.width === 'number' ? value.width : 0,
    height: typeof value.height === 'number' ? value.height : 0,
    bytes: typeof value.bytes === 'number' ? value.bytes : 0,
    createdAt: typeof value.createdAt === 'string' ? value.createdAt : new Date().toISOString(),
  };
}

function validateEntry(value: unknown, index: number): BackupEntry {
  if (!isRecord(value)) throw new BackupError(`Entry ${index + 1} is not an object.`);
  if (typeof value.id !== 'string' || typeof value.logId !== 'string') {
    throw new BackupError(`Entry ${index + 1} is missing its log reference.`);
  }
  if (typeof value.date !== 'string' || !isDayKey(value.date)) {
    throw new BackupError(`Entry ${index + 1} has an invalid date.`);
  }
  const type = typeof value.value;
  const validValue =
    type === 'string' ||
    type === 'number' ||
    (Array.isArray(value.value) && value.value.every((item) => typeof item === 'string'));
  if (!validValue) throw new BackupError(`Entry ${index + 1} has an unsupported value.`);

  return {
    id: value.id,
    logId: value.logId,
    date: value.date,
    value: value.value as Entry['value'],
    note: typeof value.note === 'string' ? value.note : undefined,
    tags: Array.isArray(value.tags) ? value.tags.filter((tag): tag is string => typeof tag === 'string') : [],
    photos: Array.isArray(value.photos)
      ? value.photos.map(validatePhoto).filter((photo): photo is BackupPhoto => photo !== null)
      : [],
    createdAt: typeof value.createdAt === 'string' ? value.createdAt : new Date().toISOString(),
    updatedAt: typeof value.updatedAt === 'string' ? value.updatedAt : new Date().toISOString(),
  };
}

/** Validates the whole file before a single row is written. */
export function parseBackup(text: string): BackupFile {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new BackupError('That file is not valid JSON. Choose a PixelYear backup file.');
  }
  if (!isRecord(raw)) throw new BackupError('This backup file is empty or damaged.');
  if (raw.app !== 'PixelYear') throw new BackupError('This file was not created by PixelYear.');
  if (typeof raw.version !== 'number' || raw.version > BACKUP_VERSION) {
    throw new BackupError('This backup was made by a newer version of PixelYear. Update the app first.');
  }
  if (!Array.isArray(raw.logs) || !Array.isArray(raw.entries)) {
    throw new BackupError('This backup is missing its logs or entries.');
  }

  const logs = raw.logs.map(validateLog);
  if (new Set(logs.map((log) => log.id)).size !== logs.length) {
    throw new BackupError('This backup contains duplicate log ids.');
  }
  const logIds = new Set(logs.map((log) => log.id));
  const entries = raw.entries.map(validateEntry);
  const orphans = entries.filter((entry) => !logIds.has(entry.logId));
  if (orphans.length > 0) {
    throw new BackupError(`${orphans.length} entries point at logs that are missing from the file.`);
  }

  const settings = isRecord(raw.settings) ? (raw.settings as unknown as Settings) : undefined;
  return {
    app: 'PixelYear',
    version: raw.version,
    exportedAt: typeof raw.exportedAt === 'string' ? raw.exportedAt : new Date().toISOString(),
    logs,
    entries,
    settings: settings ? { ...settings, id: 'app' } : undefined,
  };
}

export async function blobToBase64(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = '';
  const chunk = 0x8000;
  for (let index = 0; index < bytes.length; index += chunk) {
    binary += String.fromCharCode(...bytes.subarray(index, index + chunk));
  }
  return btoa(binary);
}

export function base64ToBlob(data: string, mime: string): Blob {
  const binary = atob(data);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return new Blob([bytes], { type: mime });
}

export function backupFileName(date = new Date()): string {
  const stamp = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  return `pixelyear-backup-${stamp}.json`;
}
