import { useCallback, useEffect, useRef, useState } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';

// Check for a new deployment occasionally so long sessions notice updates too.
const UPDATE_CHECK_INTERVAL = 60 * 60 * 1000;

export function usePwaUpdate() {
  const [needRefresh, setNeedRefresh] = useState(false);
  const intervalRef = useRef<number | null>(null);

  const { updateServiceWorker } = useRegisterSW({
    immediate: true,
    // autoUpdate activates the new worker immediately; intercept the reload so
    // we can show a banner instead of refreshing the page mid-action.
    onNeedReload: () => setNeedRefresh(true),
    onNeedRefresh: () => setNeedRefresh(true),
    onRegisteredSW(_swUrl, registration) {
      if (intervalRef.current !== null) window.clearInterval(intervalRef.current);
      if (!registration) return;
      intervalRef.current = window.setInterval(() => {
        if (!navigator.onLine) return;
        void registration.update().catch(() => undefined);
      }, UPDATE_CHECK_INTERVAL);
    },
  });

  useEffect(() => {
    return () => {
      if (intervalRef.current !== null) window.clearInterval(intervalRef.current);
    };
  }, []);

  const refresh = useCallback(async () => {
    setNeedRefresh(false);
    // In autoUpdate mode the new worker is already active, so a reload is enough.
    await updateServiceWorker(true);
    window.location.reload();
  }, [updateServiceWorker]);

  const dismiss = useCallback(() => setNeedRefresh(false), []);

  return { needRefresh, refresh, dismiss };
}
