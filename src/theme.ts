import type { ThemeMode } from './types/models';
import { accentInk, hexToChannels, lighten } from './utils/palette';

const THEME_MIRROR_KEY = 'pixelyear:theme';
const LIGHT_BG = '#F6F6FA';
const DARK_BG = '#12131A';

export function applyAccent(accent: string): void {
  const channels = hexToChannels(accent);
  if (!channels) return;
  const ink = hexToChannels(accentInk(accent));
  const root = document.documentElement;
  root.style.setProperty('--accent', channels);
  if (ink) root.style.setProperty('--accent-ink', ink);
}

/** Applies theme + accent and returns whether the resolved theme is dark. */
export function applyTheme(theme: ThemeMode, accent: string, systemPrefersDark: boolean): boolean {
  const dark = theme === 'dark' || (theme === 'system' && systemPrefersDark);
  const root = document.documentElement;
  root.classList.toggle('dark', dark);
  root.style.colorScheme = dark ? 'dark' : 'light';
  applyAccent(dark ? lighten(accent, 0.18) : accent);

  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (meta) meta.content = dark ? DARK_BG : LIGHT_BG;
  try {
    localStorage.setItem(THEME_MIRROR_KEY, dark ? 'dark' : 'light');
  } catch {
    // Private-mode storage can fail; the visual theme still applies.
  }
  return dark;
}

/**
 * Theme lives in IndexedDB, which cannot be read before React mounts. A tiny
 * mirror in localStorage avoids a bright flash when the app opens in dark mode.
 */
export function readMirroredTheme(): 'light' | 'dark' | null {
  try {
    const value = localStorage.getItem(THEME_MIRROR_KEY);
    return value === 'light' || value === 'dark' ? value : null;
  } catch {
    return null;
  }
}
