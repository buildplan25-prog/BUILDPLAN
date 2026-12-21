import { useState } from 'react';
import { Bell, BellOff, Volume2, VolumeX, X, CheckCircle2, Info, Send } from 'lucide-react';
import type { NotificationSettings } from '../types/workout';
import {
  getNotificationPermissionStatus,
  requestBrowserNotificationPermission,
  sendBuildplanNotification,
  type BrowserNotificationSupport,
} from '../utils/notifications';

interface NotificationsModalProps {
  settings: NotificationSettings;
  onSave: (next: NotificationSettings) => void;
  onClose: () => void;
}

export function NotificationsModal({ settings, onSave, onClose }: NotificationsModalProps) {
  const [draft, setDraft] = useState<NotificationSettings>(settings);
  const [permission, setPermission] = useState<BrowserNotificationSupport>(() =>
    getNotificationPermissionStatus(),
  );
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleEnableBrowser = async () => {
    setBusy(true);
    setStatusMsg(null);
    const result = await requestBrowserNotificationPermission();
    setPermission(result);
    setBusy(false);

    if (result === 'granted') {
      const updated = { ...draft, enabled: true };
      setDraft(updated);
      onSave(updated);
      setStatusMsg('Notifications enabled! Reminders will appear while BUILDPLAN is open or installed.');
    } else if (result === 'denied') {
      const updated = { ...draft, enabled: false };
      setDraft(updated);
      onSave(updated);
      setStatusMsg('Browser alerts are off on this device. Your reminder times and sounds are still saved in-app.');
    } else if (result === 'unsupported') {
      setStatusMsg('In-app reminders and alert sounds still work when BUILDPLAN is open.');
    }
  };

  const handleToggleEnabled = async () => {
    if (!draft.enabled) {
      if (permission === 'granted') {
        setDraft((prev) => ({ ...prev, enabled: true }));
      } else {
        await handleEnableBrowser();
      }
    } else {
      setDraft((prev) => ({ ...prev, enabled: false }));
    }
  };

  const handleSendTest = async () => {
    setStatusMsg(null);
    if (permission !== 'granted') {
      const result = await requestBrowserNotificationPermission();
      setPermission(result);
      if (result !== 'granted') {
        setStatusMsg('Allow browser notifications first to send a test alert.');
        return;
      }
    }
    const ok = await sendBuildplanNotification(
      'BUILDPLAN Reminder',
      'Plan Smart. Build Stronger. Time for your session today!',
      'bp-test-alert',
    );
    setStatusMsg(
      ok
        ? 'Test notification sent!'
        : 'Browser alert could not be shown right now. Check your device notification settings.',
    );
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(draft);
    onClose();
  };

  return (
    <div
      className="bm-backdrop fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="notifications-title"
      onClick={onClose}
    >
      <div
        className="bp-card bp-modal-panel bp-modal-shell flex w-full max-w-lg flex-col overflow-hidden rounded-t-2xl border sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-[var(--bp-border)]/60 px-5 py-4 sm:px-6">
          <div>
            <h2 id="notifications-title" className="text-lg font-bold text-[#F4F8FF]">
              Notifications &amp; Reminders
            </h2>
            <p className="mt-0.5 text-xs text-[var(--bp-muted)]">
              Set gentle workout, habit, and timer reminders for your routine.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close notifications modal"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[var(--bp-muted)] hover:bg-[var(--bp-surface-hover)] hover:text-[#F4F8FF]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSave} className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <div className="bp-scroll-touch min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-5 py-4 sm:px-6">
            {/* Calm Status Info Banner */}
            <div
              className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-xs leading-relaxed ${
                permission === 'granted' && draft.enabled
                  ? 'border-[#22C55E]/45 bg-[#15803D]/15 text-[#DCFCE7]'
                  : 'border-[var(--bp-accent)]/35 bg-[var(--bp-surface)]/80 text-[var(--bp-tint-text)]'
              }`}
            >
              {permission === 'granted' && draft.enabled ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#22C55E]" aria-hidden="true" />
              ) : (
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--bp-accent)]" aria-hidden="true" />
              )}
              <span>
                {permission === 'unsupported'
                  ? 'Pop-up push alerts are unavailable in this mobile browser view. Your reminder times and sounds still work inside BUILDPLAN.'
                  : permission === 'denied'
                    ? 'Pop-up alerts are currently turned off in your browser settings. You can still save reminder times and alert sounds here.'
                    : permission === 'granted'
                      ? draft.enabled
                        ? 'Notifications are active. Reminders fire while BUILDPLAN is open or installed.'
                        : 'Browser permission granted, currently paused.'
                      : 'Tap Enable below to turn on reminders while BUILDPLAN is open or installed.'}
              </span>
            </div>

            {/* Master Toggle */}
            <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--bp-border)]/70 bg-[var(--bp-bg)]/70 px-4 py-3">
              <div className="flex items-center gap-3">
                {draft.enabled ? (
                  <Bell className="h-5 w-5 shrink-0 text-[var(--bp-accent)]" aria-hidden="true" />
                ) : (
                  <BellOff className="h-5 w-5 shrink-0 text-[var(--bp-muted)]" aria-hidden="true" />
                )}
                <div>
                  <p className="text-sm font-semibold text-[#F4F8FF]">Reminders</p>
                  <p className="text-[11px] text-[var(--bp-muted)]">Workout &amp; daily habit alerts</p>
                </div>
              </div>
              <button
                type="button"
                disabled={busy || permission === 'unsupported'}
                onClick={() => void handleToggleEnabled()}
                className={`min-h-[36px] shrink-0 rounded-lg px-3.5 text-xs font-bold transition-colors disabled:opacity-50 ${
                  draft.enabled
                    ? 'bg-[#22C55E] text-[#03150A]'
                    : 'bm-btn-primary'
                }`}
              >
                {busy ? 'Requesting…' : draft.enabled ? 'Enabled' : 'Enable'}
              </button>
            </div>

            {/* Sound Toggle */}
            <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--bp-border)]/70 bg-[var(--bp-bg)]/70 px-4 py-3">
              <div className="flex items-center gap-3">
                {draft.soundEnabled ? (
                  <Volume2 className="h-5 w-5 shrink-0 text-[#22C55E]" aria-hidden="true" />
                ) : (
                  <VolumeX className="h-5 w-5 shrink-0 text-[var(--bp-muted)]" aria-hidden="true" />
                )}
                <div>
                  <p className="text-sm font-semibold text-[#F4F8FF]">Celebration &amp; alert sounds</p>
                  <p className="text-[11px] text-[var(--bp-muted)]">Plays chime on rank-up and timer completion</p>
                </div>
              </div>
              <input
                type="checkbox"
                aria-label="Enable celebration and alert sounds"
                checked={draft.soundEnabled}
                onChange={(e) => setDraft((prev) => ({ ...prev, soundEnabled: e.target.checked }))}
                className="h-5 w-5 shrink-0 cursor-pointer accent-[#22C55E]"
              />
            </div>

            {/* Workout Reminder Time */}
            <div className="space-y-3 rounded-xl border border-[var(--bp-border)]/70 bg-[var(--bp-bg)]/70 p-4">
              <div className="flex items-center justify-between gap-3">
                <label htmlFor="rem-workout-toggle" className="text-sm font-semibold text-[#F4F8FF]">
                  Daily workout reminder
                </label>
                <input
                  id="rem-workout-toggle"
                  type="checkbox"
                  checked={draft.workoutReminderEnabled}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, workoutReminderEnabled: e.target.checked }))
                  }
                  className="h-4 w-4 cursor-pointer accent-[var(--bp-accent)]"
                />
              </div>
              <input
                type="time"
                aria-label="Workout reminder time"
                value={draft.workoutReminderTime}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, workoutReminderTime: e.target.value }))
                }
                className="w-full rounded-lg border border-[var(--bp-border)] bg-[var(--bp-surface)] px-3 py-2 text-sm tabular-nums text-[#F4F8FF] focus:border-[var(--bp-accent)] focus:outline-none"
              />
            </div>

            {/* Habit Reminder Time */}
            <div className="space-y-3 rounded-xl border border-[var(--bp-border)]/70 bg-[var(--bp-bg)]/70 p-4">
              <div className="flex items-center justify-between gap-3">
                <label htmlFor="rem-habit-toggle" className="text-sm font-semibold text-[#F4F8FF]">
                  Daily habits reminder
                </label>
                <input
                  id="rem-habit-toggle"
                  type="checkbox"
                  checked={draft.habitReminderEnabled}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, habitReminderEnabled: e.target.checked }))
                  }
                  className="h-4 w-4 cursor-pointer accent-[#22C55E]"
                />
              </div>
              <input
                type="time"
                aria-label="Daily habits reminder time"
                value={draft.habitReminderTime}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, habitReminderTime: e.target.value }))
                }
                className="w-full rounded-lg border border-[var(--bp-border)] bg-[var(--bp-surface)] px-3 py-2 text-sm tabular-nums text-[#F4F8FF] focus:border-[var(--bp-accent)] focus:outline-none"
              />
            </div>

            {permission === 'granted' && (
              <button
                type="button"
                onClick={() => void handleSendTest()}
                className="bm-btn-secondary flex min-h-[40px] w-full items-center justify-center gap-2 rounded-lg px-4 text-xs font-semibold"
              >
                <Send className="h-3.5 w-3.5 text-[var(--bp-accent)]" aria-hidden="true" />
                <span>Send test notification</span>
              </button>
            )}

            {statusMsg && (
              <p role="status" className="rounded-lg border border-[var(--bp-accent)]/35 bg-[var(--bp-strong)]/15 px-3 py-2 text-xs text-[#F4F8FF]">
                {statusMsg}
              </p>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-3 border-t border-[var(--bp-border)]/60 bg-[var(--bp-surface-2)]/95 px-5 py-3.5 sm:px-6">
            <button
              type="submit"
              className="bm-btn-primary inline-flex min-h-[44px] flex-1 items-center justify-center rounded-lg px-4 text-sm font-semibold"
            >
              Save preferences
            </button>
            <button
              type="button"
              onClick={onClose}
              className="bm-btn-secondary inline-flex min-h-[44px] items-center justify-center rounded-lg px-4 text-sm font-medium"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
