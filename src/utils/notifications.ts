import type { NotificationSettings } from '../types/workout';
import { withBasePath } from './paths';

const NOTIFICATION_ICON = withBasePath('pwa-192x192.png');

export type BrowserNotificationSupport = 'granted' | 'denied' | 'default' | 'unsupported';

export const DEFAULT_NOTIFICATION_SETTINGS: NotificationSettings = {
  enabled: false,
  soundEnabled: true,
  workoutReminderEnabled: true,
  workoutReminderTime: '18:00',
  habitReminderEnabled: true,
  habitReminderTime: '20:00',
  timerAlertEnabled: true,
};

export function getNotificationPermissionStatus(): BrowserNotificationSupport {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestBrowserNotificationPermission(): Promise<BrowserNotificationSupport> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  try {
    const result = await Notification.requestPermission();
    return result;
  } catch {
    return 'denied';
  }
}

export async function sendBuildplanNotification(
  title: string,
  body: string,
  tag: string,
): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  if (Notification.permission !== 'granted') return false;

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(title, {
          body,
          icon: NOTIFICATION_ICON,
          badge: NOTIFICATION_ICON,
          tag,
        });
        return true;
      }
    }
    new Notification(title, {
      body,
      icon: NOTIFICATION_ICON,
      tag,
    });
    return true;
  } catch {
    return false;
  }
}

export function isValidTimeHHMM(value: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

/**
 * Checks whether a daily reminder should fire right now for the given HH:MM clock string.
 */
export function shouldFireReminder(params: {
  enabled: boolean;
  reminderEnabled: boolean;
  reminderTime: string;
  currentTimeHHMM: string;
  todayKey: string;
  lastFiredDate?: string;
}): boolean {
  if (!params.enabled || !params.reminderEnabled) return false;
  if (!isValidTimeHHMM(params.reminderTime)) return false;
  if (params.lastFiredDate === params.todayKey) return false;
  return params.reminderTime === params.currentTimeHHMM;
}
