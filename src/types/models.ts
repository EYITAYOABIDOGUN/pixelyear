import type { IconName } from './icons';

export type LogType = 'rating' | 'mood' | 'number' | 'yes_no' | 'text' | 'multi_choice';

export type LevelValue = number | string;

export interface Level {
  label: string;
  color: string;
  value: LevelValue;
}

export interface Log {
  id: string;
  name: string;
  type: LogType;
  icon: IconName;
  levels: Level[];
  unit?: string;
  goal?: number;
  paletteId?: string;
  createdAt: string;
  archived: boolean;
  order: number;
}

export interface Photo {
  id: string;
  blob: Blob;
  width: number;
  height: number;
  bytes: number;
  createdAt: string;
}

export type EntryValue = number | string | string[];

export interface Entry {
  id: string;
  logId: string;
  /** Local calendar day, `YYYY-MM-DD`. Never a UTC timestamp. */
  date: string;
  value: EntryValue;
  note?: string;
  photos: Photo[];
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export type ThemeMode = 'light' | 'dark' | 'system';

export type WeekStartsOn = 0 | 1;

export type GridLayout = 'pixels' | 'calendar' | 'week';

export interface Settings {
  id: 'app';
  theme: ThemeMode;
  accent: string;
  weekStartsOn: WeekStartsOn;
  reminderTime: string;
  remindersEnabled: boolean;
  pinHash?: string;
  pinSalt?: string;
  biometricCredentialId?: string;
  defaultLogId?: string;
  language: 'en';
  gridLayout: GridLayout;
  onboarded: boolean;
}

export const LOG_TYPE_LABELS: Record<LogType, string> = {
  rating: 'Rating',
  mood: 'Mood',
  number: 'Number',
  yes_no: 'Yes / no',
  text: 'Text',
  multi_choice: 'Multi-choice',
};
