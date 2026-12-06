import { format } from 'date-fns';
import type { WeekStartsOn } from '../types/models';

export const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Day keys are always local calendar strings. Building dates at 12:00 keeps
 * daylight-saving shifts from moving a key into the previous or next day.
 */
export function toKey(date: Date): string {
  return format(date, 'yyyy-MM-dd');
}

export function fromParts(year: number, monthIndex: number, day: number): Date {
  return new Date(year, monthIndex, day, 12, 0, 0, 0);
}

export function parseKey(key: string): Date {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day, 12, 0, 0, 0);
}

export function isDayKey(value: unknown): value is string {
  if (typeof value !== 'string' || !DAY_KEY.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day, 12, 0, 0, 0);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

export function todayKey(): string {
  return toKey(new Date());
}

export function dayKey(year: number, monthIndex: number, day: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function daysInYear(year: number): number {
  return isLeapYear(year) ? 366 : 365;
}

export function daysInMonth(year: number, monthIndex: number): number {
  return new Date(year, monthIndex + 1, 0).getDate();
}

export function isFutureKey(key: string): boolean {
  return key > todayKey();
}

export function addDaysToKey(key: string, days: number): string {
  const date = parseKey(key);
  date.setDate(date.getDate() + days);
  return toKey(date);
}

export function addMonthsToKey(key: string, months: number): string {
  const date = parseKey(key);
  date.setMonth(date.getMonth() + months);
  return toKey(date);
}

export function monthName(monthIndex: number): string {
  return MONTH_NAMES[monthIndex] ?? '';
}

export function monthShort(monthIndex: number): string {
  return monthName(monthIndex).slice(0, 3);
}

export function formatLongDate(key: string): string {
  return format(parseKey(key), 'EEEE, d MMMM');
}

export function formatMediumDate(key: string): string {
  return format(parseKey(key), 'd MMM yyyy');
}

export function weekdayLabels(weekStartsOn: WeekStartsOn): string[] {
  return WEEKDAY_SHORT.map((_, index) => WEEKDAY_SHORT[(index + weekStartsOn) % 7] ?? '');
}

/** Monday-first column for a given JS weekday (0 = Sunday). */
export function weekdayColumn(weekday: number, weekStartsOn: WeekStartsOn): number {
  return (weekday - weekStartsOn + 7) % 7;
}

export function startOfWeekKey(key: string, weekStartsOn: WeekStartsOn): string {
  const date = parseKey(key);
  return addDaysToKey(key, -weekdayColumn(date.getDay(), weekStartsOn));
}

export function yearOfKey(key: string): number {
  return Number(key.slice(0, 4));
}

export function clampYear(year: number, min = 1900, max = 2200): number {
  return Math.min(max, Math.max(min, Math.trunc(year)));
}
