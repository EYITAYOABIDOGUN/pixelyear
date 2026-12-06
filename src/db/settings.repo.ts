import { db } from './db';
import type { Settings } from '../types/models';

export const DEFAULT_SETTINGS: Settings = {
  id: 'app',
  theme: 'system',
  accent: '#6E63EF',
  weekStartsOn: 1,
  reminderTime: '20:00',
  remindersEnabled: false,
  language: 'en',
  gridLayout: 'pixels',
  onboarded: false,
};

export async function getSettings(): Promise<Settings> {
  const stored = await db.settings.get('app');
  return stored ? { ...DEFAULT_SETTINGS, ...stored } : { ...DEFAULT_SETTINGS };
}

export async function updateSettings(patch: Partial<Omit<Settings, 'id'>>): Promise<Settings> {
  const current = await getSettings();
  const next: Settings = { ...current, ...patch, id: 'app' };
  await db.settings.put(next);
  return next;
}
