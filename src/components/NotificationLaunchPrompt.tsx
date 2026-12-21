import { useEffect, useState } from 'react';
import { Bell } from 'lucide-react';
import {
  getNotificationPermissionStatus,
  requestBrowserNotificationPermission,
} from '../utils/notifications';

function shouldShowLaunchPrompt(userId: string | null): boolean {
  if (typeof window === 'undefined' || !userId) return false;
  if (getNotificationPermissionStatus() !== 'default') return false;
  try {
    return window.localStorage.getItem(`bp_notification_prompt_seen_${userId}`) !== 'true';
  } catch {
    return true;
  }
}

export function NotificationLaunchPrompt({ userId, onEnable }: { userId: string | null; onEnable: () => void }) {
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setVisible(shouldShowLaunchPrompt(userId));
  }, [userId]);

  const dismiss = () => {
    try {
      if (userId) window.localStorage.setItem(`bp_notification_prompt_seen_${userId}`, 'true');
    } catch {
      // The prompt can still be dismissed for this session.
    }
    setVisible(false);
  };

  const allow = async () => {
    setBusy(true);
    const permission = await requestBrowserNotificationPermission();
    if (permission === 'granted') onEnable();
    setBusy(false);
    dismiss();
  };

  if (!visible) return null;

  return (
    <div
      className="bm-backdrop fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="notification-launch-title"
    >
      <div className="bp-card bp-modal-panel w-full max-w-sm rounded-2xl border p-6">
        <Bell className="mb-3 h-6 w-6 text-[var(--bp-accent)]" aria-hidden="true" />
        <h2 id="notification-launch-title" className="text-lg font-bold text-[#F4F8FF]">
          Allow notifications?
        </h2>
        <p className="mt-2 text-sm text-[var(--bp-muted)]">
          Get workout and habit reminders while BUILDPLAN is open. You can change this anytime in notification settings.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <button
            type="button"
            autoFocus
            disabled={busy}
            onClick={() => void allow()}
            className="bm-btn-primary min-h-[44px] rounded-lg px-4 text-sm font-semibold"
          >
            Allow notifications
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={dismiss}
            className="bm-btn-secondary min-h-[44px] rounded-lg px-4 text-sm font-semibold"
          >
            Not now
          </button>
        </div>
      </div>
    </div>
  );
}
