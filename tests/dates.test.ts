import { describe, expect, it } from 'vitest';
import {
  addDaysToKey,
  dayKey,
  daysInMonth,
  daysInYear,
  isDayKey,
  isLeapYear,
  monthName,
  startOfWeekKey,
  weekdayColumn,
  weekdayLabels,
} from '../src/utils/dates';

describe('calendar math', () => {
  it('knows leap years, including century rules', () => {
    expect(isLeapYear(2024)).toBe(true);
    expect(isLeapYear(2025)).toBe(false);
    expect(isLeapYear(1900)).toBe(false);
    expect(isLeapYear(2000)).toBe(true);
    expect(daysInYear(2024)).toBe(366);
    expect(daysInYear(2025)).toBe(365);
  });

  it('handles February in leap and ordinary years', () => {
    expect(daysInMonth(2024, 1)).toBe(29);
    expect(daysInMonth(2025, 1)).toBe(28);
    expect(daysInMonth(2024, 11)).toBe(31);
    expect(daysInMonth(2025, 3)).toBe(30);
  });

  it('builds stable local day keys', () => {
    expect(dayKey(2026, 0, 1)).toBe('2026-01-01');
    expect(dayKey(2026, 11, 31)).toBe('2026-12-31');
    expect(isDayKey('2024-02-29')).toBe(true);
    expect(isDayKey('2025-02-29')).toBe(false);
    expect(isDayKey('2026-13-01')).toBe(false);
    expect(isDayKey('not-a-day')).toBe(false);
  });

  it('walks days across month and year boundaries', () => {
    expect(addDaysToKey('2025-12-31', 1)).toBe('2026-01-01');
    expect(addDaysToKey('2024-02-28', 1)).toBe('2024-02-29');
    expect(addDaysToKey('2025-02-28', 1)).toBe('2025-03-01');
    expect(addDaysToKey('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('keeps day keys stable through daylight-saving changes', () => {
    // Noon construction means a 23/25-hour day never shifts the calendar key.
    expect(addDaysToKey('2026-03-28', 1)).toBe('2026-03-29');
    expect(addDaysToKey('2026-03-29', 1)).toBe('2026-03-30');
    expect(addDaysToKey('2026-10-31', 1)).toBe('2026-11-01');
    expect(addDaysToKey('2026-11-01', 1)).toBe('2026-11-02');
  });

  it('changes week-start columns without touching dates', () => {
    // 1 January 2026 is a Thursday (JS weekday 4).
    expect(weekdayColumn(4, 0)).toBe(4);
    expect(weekdayColumn(4, 1)).toBe(3);
    expect(startOfWeekKey('2026-01-01', 0)).toBe('2025-12-28');
    expect(startOfWeekKey('2026-01-01', 1)).toBe('2025-12-29');
    expect(weekdayLabels(1)).toEqual(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']);
  });

  it('names months safely', () => {
    expect(monthName(0)).toBe('January');
    expect(monthName(11)).toBe('December');
    expect(monthName(12)).toBe('');
  });
});
