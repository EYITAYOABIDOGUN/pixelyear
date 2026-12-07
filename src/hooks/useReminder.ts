import { useEffect } from 'react';
import {
  getNotificationPermission,
  isNativeApp,
  requestNotificationPermission as requestNativePermission,
  showNativeTestReminder,
  syncNativeReminder,
} from '../native/notifications';
import type { Log, Settings } from '../types/models';
import { todayKey } from '../utils/dates';

const LAST_NOTICE_KEY = 'pixelyear:last-reminder';

function minutesOf(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  return (hours ?? 0) * 60 + (minutes ?? 0);
}

/**
 * On Android the reminder is a real local notification scheduled with the OS,
 * so it can fire while the app is closed. On the web there is no always-on
 * scheduler without a push server, so the original in-app check remains.
 */
export function useReminder(settings: Settings | undefined, logs: Log[] | undefined): void {
  const enabled = settings?.remindersEnabled ?? false;
  const reminderTime = settings?.reminderTime ?? '20:00';
  const activeCount = logs?.length ?? 0;

  useEffect(() => {
    if (isNativeApp()) {
      void syncNativeReminder(enabled, reminderTime, activeCount);
      return;
    }

    if (!enabled || activeCount === 0) return;

    let cancelled = false;

    async function check() {
      if (cancelled || typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
      const now = new Date();
      const minutes = now.getHours() * 60 + now.getMinutes();
      if (minutes < minutesOf(reminderTime)) return;

      const today = todayKey();
      try {
        if (localStorage.getItem(LAST_NOTICE_KEY) === today) return;
        localStorage.setItem(LAST_NOTICE_KEY, today);
      } catch {
        return;
      }

      const title = 'A pixel is waiting';
      const body = `Take ten seconds to log today. ${activeCount} ${activeCount === 1 ? 'log' : 'logs'} ready.`;
      try {
        const registration = await navigator.serviceWorker?.getRegistration();
        if (registration) {
          await registration.showNotification(title, {
            body,
            icon: './icons/icon-192.png',
            badge: './icons/icon-192.png',
            tag: 'pixelyear-daily',
          });
        } else {
          new Notification(title, { body, icon: './icons/icon-192.png' });
        }
      } catch {
        // Some Android builds silently reject notifications; the app still works.
      }
    }

    void check();
    const timer = window.setInterval(() => void check(), 60_000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [enabled, reminderTime, activeCount]);
}

export async function requestNotificationPermission(): Promise<NotificationPermission> {
  if (isNativeApp()) return requestNativePermission();
  if (typeof Notification === 'undefined') return 'denied';
  if (Notification.permission === 'granted' || Notification.permission === 'denied') return Notification.permission;
  return Notification.requestPermission();
}

export async function showTestReminder(activeCount = 0): Promise<boolean> {
  if (isNativeApp()) {
    if ((await requestNativePermission()) !== 'granted') return false;
    return showNativeTestReminder(activeCount);
  }

  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return false;
  try {
    const registration = await navigator.serviceWorker?.getRegistration();
    if (registration) {
      await registration.showNotification('PixelYear reminder works', {
        body: 'This is how your daily nudge will look. It fires while the app is open.',
        icon: './icons/icon-192.png',
        tag: 'pixelyear-test',
      });
      return true;
    }
    new Notification('PixelYear reminder works', { body: 'This is how your daily nudge will look.' });
    return true;
  } catch {
    return false;
  }
}

export { getNotificationPermission, isNativeApp };
