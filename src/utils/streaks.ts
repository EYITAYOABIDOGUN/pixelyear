import { addDaysToKey } from './dates';

export interface StreakResult {
  current: number;
  longest: number;
}

/**
 * Streaks are counted on local calendar days. A missing today does not break
 * the streak until the whole day has passed, so opening the app in the morning
 * still shows yesterday's run.
 */
export function computeStreaks(dates: Iterable<string>, today: string): StreakResult {
  const unique = Array.from(new Set(dates)).sort();
  if (unique.length === 0) return { current: 0, longest: 0 };

  const present = new Set(unique);
  let longest = 1;
  let run = 1;

  for (let index = 1; index < unique.length; index += 1) {
    const previous = unique[index - 1];
    const current = unique[index];
    if (previous && current && addDaysToKey(previous, 1) === current) {
      run += 1;
      longest = Math.max(longest, run);
    } else {
      run = 1;
    }
  }

  let cursor = present.has(today) ? today : addDaysToKey(today, -1);
  let current = 0;
  while (present.has(cursor)) {
    current += 1;
    cursor = addDaysToKey(cursor, -1);
  }

  return { current, longest };
}

/** Length of the longest unbroken run of entries falling inside a year. */
export function longestStreakInYear(dates: Iterable<string>, year: number): number {
  const prefix = `${year}-`;
  let longest = 0;
  let run = 0;
  let previous = '';

  for (const date of Array.from(new Set(dates)).sort()) {
    if (!date.startsWith(prefix)) continue;
    if (previous && addDaysToKey(previous, 1) === date) run += 1;
    else run = 1;
    longest = Math.max(longest, run);
    previous = date;
  }

  return longest;
}
