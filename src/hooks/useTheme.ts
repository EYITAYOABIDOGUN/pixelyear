import { useEffect } from 'react';
import { applyTheme } from '../theme';
import type { Settings } from '../types/models';

export function useTheme(settings: Settings | undefined): void {
  const theme = settings?.theme;
  const accent = settings?.accent;

  useEffect(() => {
    if (!theme || !accent) return;
    const query = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => applyTheme(theme, accent, query.matches);
    apply();
    if (theme !== 'system') return;
    query.addEventListener('change', apply);
    return () => query.removeEventListener('change', apply);
  }, [theme, accent]);
}
