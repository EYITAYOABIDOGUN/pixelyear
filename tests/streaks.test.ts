import { describe, expect, it } from 'vitest';
import { computeStreaks, longestStreakInYear } from '../src/utils/streaks';

describe('streaks', () => {
  it('returns zero for no entries', () => {
    expect(computeStreaks([], '2026-05-10')).toEqual({ current: 0, longest: 0 });
  });

  it('counts a current run that includes today', () => {
    const result = computeStreaks(['2026-05-07', '2026-05-08', '2026-05-09', '2026-05-10'], '2026-05-10');
    expect(result).toEqual({ current: 4, longest: 4 });
  });

  it('keeps yesterday’s run alive until today is over', () => {
    const result = computeStreaks(['2026-05-07', '2026-05-08', '2026-05-09'], '2026-05-10');
    expect(result.current).toBe(3);
  });

  it('breaks the current streak after a fully missed day', () => {
    const result = computeStreaks(['2026-05-01', '2026-05-02', '2026-05-03'], '2026-05-10');
    expect(result.current).toBe(0);
    expect(result.longest).toBe(3);
  });

  it('finds the longest run across gaps and duplicates', () => {
    const result = computeStreaks(
      ['2026-01-01', '2026-01-02', '2026-01-02', '2026-01-03', '2026-01-10', '2026-01-11'],
      '2026-01-11',
    );
    expect(result.longest).toBe(3);
    expect(result.current).toBe(2);
  });

  it('works across month and year boundaries', () => {
    const result = computeStreaks(['2025-12-30', '2025-12-31', '2026-01-01', '2026-01-02'], '2026-01-02');
    expect(result.longest).toBe(4);
    expect(result.current).toBe(4);
  });

  it('counts a leap day as a normal day', () => {
    const result = computeStreaks(['2024-02-28', '2024-02-29', '2024-03-01'], '2024-03-01');
    expect(result.current).toBe(3);
  });

  it('can restrict the longest run to one year', () => {
    const dates = ['2024-12-30', '2024-12-31', '2025-01-01', '2025-01-02', '2025-01-03'];
    expect(longestStreakInYear(dates, 2025)).toBe(3);
    expect(longestStreakInYear(dates, 2024)).toBe(2);
  });
});
