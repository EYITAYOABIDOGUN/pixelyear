import { Capacitor } from '@capacitor/core';
import {
  LocalNotifications,
  type PermissionStatus,
  type ScheduleResult,
} from '@capacitor/local-notifications';

const REMINDER_NOTIFICATION_ID = 41_001;
const TEST_NOTIFICATION_ID = 41_002;

export type ReminderPermission = 'granted' | 'denied' | 'default';

export interface ReminderSyncResult {
  scheduled: boolean;
  exact: boolean;
  warning?: string;
}

export function isNativeApp(): boolean {
  return Capacitor.isNativePlatform();
}

function mapPermission(state: PermissionStatus['display']): ReminderPermission {
  if (state === 'granted') return 'granted';
  if (state === 'denied') return 'denied';
  return 'default';
}

function parseReminderTime(time: string): { hour: number; minute: number } {
  const [rawHour, rawMinute] = time.split(':').map(Number);
  const hour = Number.isFinite(rawHour) ? Math.min(23, Math.max(0, rawHour)) : 20;
  const minute = Number.isFinite(rawMinute) ? Math.min(59, Math.max(0, rawMinute)) : 0;
  return { hour, minute };
}

function reminderBody(activeCount: number): string {
  return `Take ten seconds to log today. ${activeCount} ${activeCount === 1 ? 'log' : 'logs'} ready.`;
}

export async function getNotificationPermission(): Promise<ReminderPermission> {
  if (!isNativeApp()) {
    if (typeof Notification === 'undefined') return 'denied';
    return Notification.permission;
  }
  try {
    return mapPermission((await LocalNotifications.checkPermissions()).display);
  } catch {
    return 'denied';
  }
}

export async function requestNotificationPermission(): Promise<ReminderPermission> {
  if (!isNativeApp()) {
    if (typeof Notification === 'undefined') return 'denied';
    if (Notification.permission === 'granted' || Notification.permission === 'denied') {
      return Notification.permission;
    }
    return Notification.requestPermission();
  }
  try {
    // On Android 13+ this triggers the POST_NOTIFICATIONS runtime prompt.
    return mapPermission((await LocalNotifications.requestPermissions()).display);
  } catch {
    return 'denied';
  }
}

async function exactAlarmsAllowed(): Promise<boolean> {
  if (Capacitor.getPlatform() !== 'android') return true;
  try {
    // Android 12+ can deny SCHEDULE_EXACT_ALARM. In that case we deliberately
    // schedule an inexact alarm rather than sending the user to system settings.
    const status = await LocalNotifications.checkExactNotificationSetting();
    return status.exact_alarm === 'granted';
  } catch {
    return false;
  }
}

async function cancelNotification(id: number): Promise<void> {
  try {
    await LocalNotifications.cancel({ notifications: [{ id }] });
  } catch {
    // Nothing was scheduled, which is fine.
  }
}

/**
 * Keeps exactly one daily reminder scheduled with Android's alarm manager, so
 * it can fire while PixelYear is closed. Web scheduling stays in useReminder.
 */
export async function syncNativeReminder(
  enabled: boolean,
  reminderTime: string,
  activeCount: number,
): Promise<ReminderSyncResult> {
  if (!isNativeApp()) return { scheduled: false, exact: true };

  await cancelNotification(REMINDER_NOTIFICATION_ID);
  if (!enabled || activeCount === 0) return { scheduled: false, exact: true };

  if ((await getNotificationPermission()) !== 'granted') {
    return {
      scheduled: false,
      exact: true,
      warning: 'Notifications are not allowed for PixelYear.',
    };
  }

  const exact = await exactAlarmsAllowed();
  const { hour, minute } = parseReminderTime(reminderTime);

  try {
    const result: ScheduleResult = await LocalNotifications.schedule({
      notifications: [
        {
          id: REMINDER_NOTIFICATION_ID,
          title: 'A pixel is waiting',
          body: reminderBody(activeCount),
          autoCancel: true,
          schedule: {
            on: { hour, minute },
            repeats: true,
            allowWhileIdle: true,
          },
          // Falls back to an inexact alarm when Android has not granted the
          // exact-alarm setting, avoiding an unexpected system settings screen.
          isExactNotification: exact,
        },
      ],
    });

    return {
      scheduled: true,
      exact: exact && !result.warning,
      warning: result.warning?.message,
    };
  } catch (cause) {
    return {
      scheduled: false,
      exact: false,
      warning: cause instanceof Error ? cause.message : 'Could not schedule the reminder.',
    };
  }
}

export async function showNativeTestReminder(activeCount: number): Promise<boolean> {
  if (!isNativeApp()) return false;
  if ((await getNotificationPermission()) !== 'granted') return false;

  await cancelNotification(TEST_NOTIFICATION_ID);
  const exact = await exactAlarmsAllowed();
  try {
    await LocalNotifications.schedule({
      notifications: [
        {
          id: TEST_NOTIFICATION_ID,
          title: 'PixelYear reminder works',
          body:
            activeCount > 0
              ? `This is how your daily nudge will look. ${activeCount} ${
                  activeCount === 1 ? 'log is' : 'logs are'
                } ready.`
              : 'This is how your daily nudge will look. It fires even when PixelYear is closed.',
          autoCancel: true,
          // Never send the user to Android's exact-alarm settings for a test.
          isExactNotification: exact,
          schedule: {
            at: new Date(Date.now() + 1_500),
            allowWhileIdle: true,
          },
        },
      ],
    });
    return true;
  } catch {
    return false;
  }
}
