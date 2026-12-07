import { Capacitor, SystemBars, SystemBarsStyle } from '@capacitor/core';
import { useEffect } from 'react';
import { applyTheme } from '../theme';
import type { Settings } from '../types/models';

export function useTheme(settings: Settings | undefined): void {
  const theme = settings?.theme;
  const accent = settings?.accent;

  useEffect(() => {
    if (!theme || !accent) return;
    const query = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const dark = applyTheme(theme, accent, query.matches);
      if (Capacitor.isNativePlatform()) {
        // Match Android's status/navigation bar icons to the in-app theme,
        // including when the user overrides the system theme.
        void SystemBars.setStyle({ style: dark ? SystemBarsStyle.Dark : SystemBarsStyle.Light }).catch(
          () => undefined,
        );
      }
    };
    apply();
    if (theme !== 'system') return;
    query.addEventListener('change', apply);
    return () => query.removeEventListener('change', apply);
  }, [theme, accent]);
}
