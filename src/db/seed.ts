import type { Level, Log, LogType } from '../types/models';
import type { LogIconName } from '../types/icons';
import { levelsForLabels, paletteById } from '../utils/palette';
import { db } from './db';
import { createLog } from './logs.repo';
import { updateSettings } from './settings.repo';

export interface LogPreset {
  key: string;
  name: string;
  description: string;
  type: LogType;
  icon: LogIconName;
  paletteId: string;
  labels?: string[];
  levels?: Level[];
  unit?: string;
  goal?: number;
}

export const PRESETS: LogPreset[] = [
  {
    key: 'rate-day',
    name: 'Rate my day',
    description: 'Five soft stars for the shape of the day.',
    type: 'rating',
    icon: 'star',
    paletteId: 'iris',
    labels: ['Rough', 'Meh', 'Okay', 'Good', 'Great'],
  },
  {
    key: 'mood',
    name: 'Mood',
    description: 'Name the feeling in one tap.',
    type: 'mood',
    icon: 'smile',
    paletteId: 'mood',
    labels: ['Awful', 'Low', 'Okay', 'Good', 'Great'],
  },
  {
    key: 'energy',
    name: 'Energy',
    description: 'How much fuel was in the tank?',
    type: 'rating',
    icon: 'bolt',
    paletteId: 'sunset',
    labels: ['Empty', 'Low', 'Steady', 'Charged', 'Electric'],
  },
  {
    key: 'sleep',
    name: 'Sleep',
    description: 'Hours slept each night.',
    type: 'number',
    icon: 'moon',
    paletteId: 'ocean',
    unit: 'h',
    goal: 8,
  },
  {
    key: 'steps',
    name: 'Steps',
    description: 'Movement through the day.',
    type: 'number',
    icon: 'footsteps',
    paletteId: 'forest',
    unit: 'steps',
    goal: 8000,
  },
  {
    key: 'training',
    name: 'Training',
    description: 'Did you move your body?',
    type: 'yes_no',
    icon: 'dumbbell',
    paletteId: 'forest',
    labels: ['Trained', 'Rest'],
  },
  {
    key: 'weather',
    name: 'Weather',
    description: 'The sky outside your window.',
    type: 'multi_choice',
    icon: 'cloudSun',
    paletteId: 'ocean',
    levels: [
      { label: 'Sunny', value: 'Sunny', color: '#F2C46B' },
      { label: 'Cloudy', value: 'Cloudy', color: '#B8C4D6' },
      { label: 'Rain', value: 'Rain', color: '#7FB3DE' },
      { label: 'Storm', value: 'Storm', color: '#9A8FD0' },
      { label: 'Snow', value: 'Snow', color: '#D7EAF3' },
    ],
  },
  {
    key: 'dreams',
    name: 'Dreams',
    description: 'What stayed with you this morning?',
    type: 'text',
    icon: 'cloud',
    paletteId: 'candy',
  },
  {
    key: 'water',
    name: 'Water',
    description: 'Glasses of water through the day.',
    type: 'number',
    icon: 'droplet',
    paletteId: 'ocean',
    unit: 'glasses',
    goal: 8,
  },
  {
    key: 'symptoms',
    name: 'Symptoms',
    description: 'Track what showed up, without judgement.',
    type: 'multi_choice',
    icon: 'heartPulse',
    paletteId: 'mood',
    levels: [
      { label: 'Headache', value: 'Headache', color: '#E79AA6' },
      { label: 'Fatigue', value: 'Fatigue', color: '#C3B2E0' },
      { label: 'Cramps', value: 'Cramps', color: '#E7A9C4' },
      { label: 'Nausea', value: 'Nausea', color: '#B7D8B2' },
      { label: 'Sore throat', value: 'Sore throat', color: '#F0C08C' },
    ],
  },
  {
    key: 'period',
    name: 'Period',
    description: 'Flow, tracked gently.',
    type: 'rating',
    icon: 'calendarHeart',
    paletteId: 'blossom',
    labels: ['None', 'Spotting', 'Light', 'Medium', 'Heavy'],
  },
  {
    key: 'spending',
    name: 'Spending',
    description: 'What left your wallet today?',
    type: 'number',
    icon: 'coin',
    paletteId: 'mono',
    unit: '$',
  },
  {
    key: 'gratitude',
    name: 'Gratitude',
    description: 'One good thing worth keeping.',
    type: 'text',
    icon: 'leaf',
    paletteId: 'forest',
  },
  {
    key: 'focus',
    name: 'Focus',
    description: 'Hours of deep, undistracted work.',
    type: 'number',
    icon: 'target',
    paletteId: 'iris',
    unit: 'h',
    goal: 3,
  },
];

export function presetLevels(preset: LogPreset): Level[] {
  if (preset.levels) return preset.levels.map((level) => ({ ...level }));
  if (preset.type === 'number' || preset.type === 'text') return [];

  const labels = preset.labels ?? ['Low', 'Medium', 'High'];
  if (preset.type === 'yes_no') {
    return [
      { label: labels[0] ?? 'Yes', value: 1, color: '#58B98A' },
      { label: labels[1] ?? 'No', value: 0, color: '#B9BDCC' },
    ];
  }

  return levelsForLabels(labels, preset.type, preset.paletteId);
}

export function presetColor(preset: LogPreset): string {
  const levels = presetLevels(preset);
  return levels[levels.length - 1]?.color ?? paletteById(preset.paletteId).colors[3];
}

export async function createLogFromPreset(preset: LogPreset): Promise<Log> {
  return createLog({
    name: preset.name,
    type: preset.type,
    icon: preset.icon,
    levels: presetLevels(preset),
    unit: preset.unit,
    goal: preset.goal,
    paletteId: preset.paletteId,
  });
}

/** First run: write the starter log once, then mark onboarding complete. */
export async function completeOnboarding(): Promise<void> {
  const existing = await db.logs.count();
  if (existing > 0) {
    await updateSettings({ onboarded: true });
    return;
  }
  const starter = await createLogFromPreset(PRESETS[0]);
  await updateSettings({ onboarded: true, defaultLogId: starter.id });
}
