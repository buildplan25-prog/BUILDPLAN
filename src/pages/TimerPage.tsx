import { useEffect, useRef, useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  BellOff,
  Plus,
  Minus,
  Trash2,
  Coffee,
  Dumbbell,
  Moon,
  Clock,
} from 'lucide-react';
import type { TimerMode, TimerSessionLog } from '../types/workout';
import { formatDateKey, formatTimerSeconds } from '../utils/calendar';

interface TimerPageProps {
  defaultSeconds: number;
  externalTrigger?: { seconds: number; nonce: number } | null;
  history: TimerSessionLog[];
  onDefaultChange: (seconds: number) => void;
  onLogSession: (mode: TimerMode, durationSeconds: number) => void;
  onClearHistory: () => void;
}

const MODE_CONFIG: Array<{
  id: TimerMode;
  label: string;
  desc: string;
  defaultSecs: number;
  icon: typeof Dumbbell;
}> = [
  { id: 'rest', label: 'Rest Set', desc: 'Between workout sets', defaultSecs: 60, icon: Dumbbell },
  { id: 'short_break', label: 'Short Break', desc: 'Quick recovery breather', defaultSecs: 120, icon: Coffee },
  { id: 'long_break', label: 'Long Break', desc: 'Full session cooldown', defaultSecs: 300, icon: Moon },
];

const QUICK_PRESETS = [15, 30, 45, 60, 75, 90, 120, 300, 600] as const;
const ALARM_DURATION_MS = 5000;

function formatPreset(seconds: number): string {
  if (seconds >= 60 && seconds % 60 === 0) return `${seconds / 60}m`;
  return `${seconds}s`;
}

function formatTimeOfDay(iso: string): string {
  try {
    return new Date(iso).toLocaleString(undefined, {
      month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export function TimerPage({
  defaultSeconds,
  externalTrigger,
  history,
  onDefaultChange,
  onLogSession,
  onClearHistory,
}: TimerPageProps) {
  const safeDefault = Math.max(5, Math.min(3600, Math.round(defaultSeconds)));
  const [mode, setMode] = useState<TimerMode>('rest');
  const [duration, setDuration] = useState<number>(safeDefault);
  const [remaining, setRemaining] = useState<number>(safeDefault);
  const [customMinutes, setCustomMinutes] = useState<string>(String(Math.floor(safeDefault / 60)));
  const [customSeconds, setCustomSeconds] = useState<string>(String(safeDefault % 60));
  const [isRunning, setIsRunning] = useState(false);
  const [runVersion, setRunVersion] = useState(0);
  const [isAlarmActive, setIsAlarmActive] = useState(false);
  const [alarmSecondsLeft, setAlarmSecondsLeft] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [round, setRound] = useState(1);
  const [autoAdvanceRound, setAutoAdvanceRound] = useState(true);

  const soundRef = useRef(soundEnabled);
  const remainingRef = useRef(remaining);
  remainingRef.current = remaining;
  soundRef.current = soundEnabled;
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const durationRef = useRef(duration);
  durationRef.current = duration;
  const autoAdvanceRef = useRef(autoAdvanceRound);
  autoAdvanceRef.current = autoAdvanceRound;
  const onLogSessionRef = useRef(onLogSession);
  onLogSessionRef.current = onLogSession;

  const audioCtxRef = useRef<AudioContext | null>(null);
  const alarmTimeoutRef = useRef<number | null>(null);
  const alarmTickRef = useRef<number | null>(null);

  const stopAlarm = () => {
    if (alarmTimeoutRef.current !== null) {
      window.clearTimeout(alarmTimeoutRef.current);
      alarmTimeoutRef.current = null;
    }
    if (alarmTickRef.current !== null) {
      window.clearInterval(alarmTickRef.current);
      alarmTickRef.current = null;
    }
    if (audioCtxRef.current) {
      try {
        void audioCtxRef.current.close();
      } catch {
        // Ignore close errors.
      }
      audioCtxRef.current = null;
    }
    setIsAlarmActive(false);
    setAlarmSecondsLeft(0);
  };

  const startFiveSecondAlarm = () => {
    stopAlarm();
    setIsAlarmActive(true);
    setAlarmSecondsLeft(5);

    const endAt = Date.now() + ALARM_DURATION_MS;
    alarmTickRef.current = window.setInterval(() => {
      const left = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
      setAlarmSecondsLeft(left);
    }, 250);

    alarmTimeoutRef.current = window.setTimeout(() => {
      stopAlarm();
    }, ALARM_DURATION_MS);

    if (!soundRef.current) return;

    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;

      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;
      const startTime = ctx.currentTime + 0.02;

      for (let sec = 0; sec < 5; sec++) {
        const base = startTime + sec;
        const notes = sec === 4 ? [659.25, 880] : [587.33, 783.99];
        notes.forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, base + idx * 0.16);
          gain.gain.setValueAtTime(0.0001, base + idx * 0.16);
          gain.gain.exponentialRampToValueAtTime(0.22, base + idx * 0.16 + 0.025);
          gain.gain.exponentialRampToValueAtTime(0.0001, base + idx * 0.16 + 0.34);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(base + idx * 0.16);
          osc.stop(base + idx * 0.16 + 0.36);
        });
      }
    } catch {
      // Visual alarm still runs if autoplay is blocked.
    }
  };

  useEffect(() => {
    return () => stopAlarm();
  }, []);

  useEffect(() => {
    if (!externalTrigger) return;
    stopAlarm();
    const clamped = Math.max(5, Math.min(3600, Math.round(externalTrigger.seconds)));
    setMode('rest');
    setDuration(clamped);
    setRemaining(clamped);
    setCustomMinutes(String(Math.floor(clamped / 60)));
    setCustomSeconds(String(clamped % 60));
    setIsRunning(true);
    setRunVersion((v) => v + 1);
  }, [externalTrigger]);

  useEffect(() => {
    if (!isRunning) return;
    const endAt = Date.now() + remainingRef.current * 1000;
    let finished = false;
    const tick = () => {
      if (finished) return;
      const secondsLeft = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
      setRemaining(secondsLeft);
      if (secondsLeft > 0) return;
      finished = true;
      window.clearInterval(interval);
      setIsRunning(false);
      startFiveSecondAlarm();
      onLogSessionRef.current(modeRef.current, durationRef.current);
      if (autoAdvanceRef.current) setRound((r) => r + 1);
    };
    const interval = window.setInterval(tick, 200);
    document.addEventListener('visibilitychange', tick);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [isRunning, runVersion]);

  const applyDuration = (seconds: number, persistDefault = true) => {
    const clamped = Math.max(5, Math.min(3600, Math.round(seconds)));
    stopAlarm();
    setIsRunning(false);
    setDuration(clamped);
    setRemaining(clamped);
    setCustomMinutes(String(Math.floor(clamped / 60)));
    setCustomSeconds(String(clamped % 60));
    if (persistDefault && mode === 'rest') onDefaultChange(clamped);
  };

  const handleSwitchMode = (nextMode: TimerMode) => {
    setMode(nextMode);
    const config = MODE_CONFIG.find((m) => m.id === nextMode);
    if (!config) return;
    const secs = nextMode === 'rest' ? safeDefault : config.defaultSecs;
    stopAlarm();
    setIsRunning(false);
    setDuration(secs);
    setRemaining(secs);
    setCustomMinutes(String(Math.floor(secs / 60)));
    setCustomSeconds(String(secs % 60));
  };

  const handleApplyCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const mins = Math.max(0, Math.min(60, Number.parseInt(customMinutes || '0', 10) || 0));
    const secs = Math.max(0, Math.min(59, Number.parseInt(customSeconds || '0', 10) || 0));
    const total = Math.max(5, Math.min(3600, mins * 60 + secs));
    applyDuration(total, mode === 'rest');
  };

  const toggleRun = () => {
    if (isAlarmActive) stopAlarm();
    if (remaining === 0) {
      setRemaining(duration);
      setIsRunning(true);
      return;
    }
    setIsRunning((prev) => !prev);
  };

  const reset = () => {
    stopAlarm();
    setIsRunning(false);
    setRemaining(duration);
  };

  const replaySession = (item: TimerSessionLog) => {
    const seconds = Math.max(5, Math.min(3600, Math.round(item.durationSeconds)));
    stopAlarm();
    setMode(item.mode);
    setDuration(seconds);
    setRemaining(seconds);
    setCustomMinutes(String(Math.floor(seconds / 60)));
    setCustomSeconds(String(seconds % 60));
    setIsRunning(true);
    setRunVersion((v) => v + 1);
  };

  const radius = 84;
  const circumference = 2 * Math.PI * radius;
  const fraction = duration > 0 ? remaining / duration : 0;
  const dashOffset = circumference * (1 - fraction);

  const todayPrefix = formatDateKey(new Date());
  const todayHistory = history.filter((h) => formatDateKey(new Date(h.completedAt)) === todayPrefix);
  const completedTodayCount = todayHistory.length;
  const totalSecondsToday = todayHistory
    .reduce((sum, item) => sum + item.durationSeconds, 0);

  return (
    <div className="bm-animate-grid space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#F4F8FF] sm:text-3xl">
            Rest Timer
          </h1>
          <p className="mt-1 text-sm text-[var(--bp-muted)]">
            Customizable countdown and break timer with a 5-second finish alarm.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setSoundEnabled((v) => !v)}
          aria-pressed={soundEnabled}
          className="bm-btn-secondary inline-flex min-h-[40px] items-center gap-2 rounded-lg px-3.5 text-xs font-semibold"
        >
          {soundEnabled ? (
            <>
              <Volume2 className="h-4 w-4 text-[var(--bp-accent)]" aria-hidden="true" />
              <span>Alarm sound on</span>
            </>
          ) : (
            <>
              <VolumeX className="h-4 w-4 text-[var(--bp-muted)]" aria-hidden="true" />
              <span>Alarm muted</span>
            </>
          )}
        </button>
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
        {/* Main Hero Timer Card */}
        <section
          aria-label="Countdown and break timer"
          className={`bp-card rounded-2xl border p-4 sm:p-8 ${
            isAlarmActive
              ? 'bm-week-complete-glow border-[#22C55E]'
              : remaining === 0
                ? 'border-[#22C55E]/70'
                : ''
          }`}
        >
          {/* Mode Tabs */}
          <div
            role="tablist"
            aria-label="Timer mode"
            className="mx-auto grid max-w-lg grid-cols-3 gap-1.5 rounded-xl border border-[var(--bp-border)] bg-[var(--bp-bg)] p-1"
          >
            {MODE_CONFIG.map((cfg) => {
              const Icon = cfg.icon;
              const active = mode === cfg.id;
              return (
                <button
                  key={cfg.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleSwitchMode(cfg.id)}
                  className={`inline-flex min-h-[42px] flex-col items-center justify-center gap-0.5 whitespace-nowrap rounded-lg px-1 py-1 text-[11px] font-semibold transition-all sm:min-h-[40px] sm:flex-row sm:gap-1.5 sm:px-2 sm:py-0 sm:text-sm ${
                    active
                      ? 'bg-[var(--bp-strong)] text-[#F4F8FF] shadow-[0_0_16px_rgba(var(--bp-strong-rgb),0.4)]'
                      : 'text-[var(--bp-muted)] hover:text-[#F4F8FF]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{cfg.label}</span>
                </button>
              );
            })}
          </div>

          {/* Large Ring */}
          <div className="mt-6 flex flex-col items-center sm:mt-7">
            <div className={`relative h-48 w-48 sm:h-64 sm:w-64 ${isAlarmActive ? 'bm-pulse-complete' : ''}`}>
              <svg className="h-full w-full -rotate-90" viewBox="0 0 200 200" aria-hidden="true">
                <defs>
                  <linearGradient id="bp-big-timer-grad" x1="0" y1="0" x2="200" y2="200" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="var(--bp-strong)" />
                    <stop offset="55%" stopColor="var(--bp-accent)" />
                    <stop offset="100%" stopColor="#22C55E" />
                  </linearGradient>
                </defs>
                <circle cx="100" cy="100" r={radius} fill="none" stroke="var(--bp-bg)" strokeWidth="12" />
                <circle
                  className="bm-timer-ring-progress"
                  cx="100"
                  cy="100"
                  r={radius}
                  fill="none"
                  stroke={isAlarmActive || remaining === 0 ? '#22C55E' : 'url(#bp-big-timer-grad)'}
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span
                  aria-live="off"
                  className={`text-5xl font-extrabold tabular-nums tracking-tight sm:text-6xl ${
                    isAlarmActive || remaining === 0 ? 'text-[#22C55E]' : 'text-[#F4F8FF]'
                  }`}
                >
                  {formatTimerSeconds(remaining)}
                </span>
                <span className="mt-1.5 text-xs font-medium text-[var(--bp-muted)]">
                  {isAlarmActive
                    ? `Finish alarm · ${alarmSecondsLeft}s left`
                    : remaining === 0
                      ? 'Time is up'
                      : isRunning
                        ? mode === 'rest'
                          ? 'Resting between sets'
                          : mode === 'short_break'
                            ? 'Short break'
                            : 'Long break'
                        : `Ready · Round ${round}`}
                </span>
              </div>
            </div>

            {isAlarmActive && (
              <button
                type="button"
                onClick={stopAlarm}
                className="mt-5 inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg border border-[#22C55E] bg-[#15803D]/30 px-6 text-sm font-semibold text-[#F4F8FF] hover:bg-[#15803D]/45"
              >
                <BellOff className="h-4 w-4" aria-hidden="true" />
                <span>Stop 5s alarm</span>
              </button>
            )}

            {/* Primary Controls */}
            <div className="mt-6 flex w-full max-w-sm items-center gap-3">
              <button
                type="button"
                onClick={toggleRun}
                className="bm-btn-primary inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl px-6 text-sm font-semibold"
              >
                {isRunning ? (
                  <>
                    <Pause className="h-4 w-4" aria-hidden="true" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4" aria-hidden="true" />
                    <span>{remaining === 0 ? 'Restart' : 'Start timer'}</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={reset}
                aria-label="Reset timer"
                className="bm-btn-secondary inline-flex h-[48px] w-[48px] shrink-0 items-center justify-center rounded-xl"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {/* Quick Presets */}
            <div className="mt-6 w-full max-w-lg">
              <p className="mb-2 text-center text-xs font-medium text-[var(--bp-muted)]">Quick durations</p>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-9" role="group" aria-label="Timer presets">
                {QUICK_PRESETS.map((secs) => (
                  <button
                    key={secs}
                    type="button"
                    onClick={() => applyDuration(secs, mode === 'rest')}
                    aria-pressed={duration === secs}
                    className={`min-h-[38px] rounded-lg border text-xs font-semibold tabular-nums transition-colors ${
                      duration === secs
                        ? 'border-[var(--bp-accent)] bg-[var(--bp-strong)]/25 text-[#F4F8FF]'
                        : 'border-[var(--bp-border)] bg-[var(--bp-bg)] text-[var(--bp-muted)] hover:border-[var(--bp-accent)]/60 hover:text-[#F4F8FF]'
                    }`}
                  >
                    {formatPreset(secs)}
                  </button>
                ))}
              </div>
            </div>

            {/* Custom Duration Setter */}
            <form onSubmit={handleApplyCustom} className="mt-5 flex w-full max-w-sm items-center gap-2">
              <input
                type="number"
                min={0}
                max={60}
                value={customMinutes}
                onChange={(e) => setCustomMinutes(e.target.value)}
                aria-label="Custom minutes"
                className="w-full min-w-0 rounded-lg border border-[var(--bp-border)] bg-[var(--bp-bg)] px-3 py-2 text-center text-sm tabular-nums text-[#F4F8FF] focus:border-[var(--bp-accent)] focus:outline-none"
              />
              <span className="text-xs font-medium text-[var(--bp-muted)]">min</span>
              <input
                type="number"
                min={0}
                max={59}
                value={customSeconds}
                onChange={(e) => setCustomSeconds(e.target.value)}
                aria-label="Custom seconds"
                className="w-full min-w-0 rounded-lg border border-[var(--bp-border)] bg-[var(--bp-bg)] px-3 py-2 text-center text-sm tabular-nums text-[#F4F8FF] focus:border-[var(--bp-accent)] focus:outline-none"
              />
              <span className="text-xs font-medium text-[var(--bp-muted)]">sec</span>
              <button
                type="submit"
                className="bm-btn-secondary min-h-[38px] shrink-0 whitespace-nowrap rounded-lg px-4 text-xs font-semibold"
              >
                Set
              </button>
            </form>
          </div>
        </section>

        {/* Right Side Panel: Round Counter + Session Log */}
        <div className="space-y-5">
          {/* Round / Set Tracker */}
          <section className="bp-card rounded-2xl border p-5" aria-label="Set and round counter">
            <h2 className="text-base font-semibold text-[#F4F8FF]">Round counter</h2>
            <p className="mt-0.5 text-xs text-[var(--bp-muted)]">Track sets or work intervals easily</p>

            <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-[var(--bp-border)]/70 bg-[var(--bp-bg)]/80 p-3">
              <button
                type="button"
                onClick={() => setRound((r) => Math.max(1, r - 1))}
                aria-label="Decrease round"
                className="bm-btn-secondary inline-flex h-10 w-10 items-center justify-center rounded-lg"
              >
                <Minus className="h-4 w-4" aria-hidden="true" />
              </button>
              <div className="text-center">
                <span className="block text-[11px] font-medium text-[var(--bp-muted)]">Current round</span>
                <span className="text-3xl font-extrabold tabular-nums text-[var(--bp-accent)]">{round}</span>
              </div>
              <button
                type="button"
                onClick={() => setRound((r) => r + 1)}
                aria-label="Increase round"
                className="bm-btn-secondary inline-flex h-10 w-10 items-center justify-center rounded-lg"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-3 flex items-center justify-between gap-3">
              <label className="flex cursor-pointer items-center gap-2 text-xs text-[var(--bp-muted)]">
                <input
                  type="checkbox"
                  checked={autoAdvanceRound}
                  onChange={(e) => setAutoAdvanceRound(e.target.checked)}
                  className="h-4 w-4 accent-[var(--bp-accent)]"
                />
                <span>Auto-advance when timer ends</span>
              </label>
              <button
                type="button"
                onClick={() => setRound(1)}
                className="text-xs font-medium text-[var(--bp-accent)] hover:underline"
              >
                Reset
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 border-t border-[var(--bp-border)]/50 pt-4 text-xs">
              <div>
                <span className="block text-[var(--bp-muted)]">Completed today</span>
                <span className="mt-0.5 block text-lg font-bold tabular-nums text-[#F4F8FF]">
                  {completedTodayCount}
                </span>
              </div>
              <div>
                <span className="block text-[var(--bp-muted)]">Total timed today</span>
                <span className="mt-0.5 block text-lg font-bold tabular-nums text-[#22C55E]">
                  {formatTimerSeconds(totalSecondsToday)}
                </span>
              </div>
            </div>
          </section>

          {/* Session History */}
          <section className="bp-card rounded-2xl border p-5" aria-label="Recent timer sessions">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-[#F4F8FF]">Recent timers</h2>
              {history.length > 0 && (
                <button
                  type="button"
                  onClick={onClearHistory}
                  aria-label="Clear timer history"
                  className="inline-flex items-center gap-1 text-xs font-medium text-[var(--bp-muted)] hover:text-red-300"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Clear</span>
                </button>
              )}
            </div>

            {history.length === 0 ? (
              <div className="mt-4 rounded-xl border border-dashed border-[var(--bp-border)] bg-[var(--bp-bg)]/60 px-4 py-6 text-center">
                <Clock className="mx-auto h-6 w-6 text-[var(--bp-accent)]/65" aria-hidden="true" />
                <p className="mt-2 text-xs text-[var(--bp-muted)]">
                  Completed rests and breaks will be logged here automatically.
                </p>
              </div>
            ) : (
              <ul className="mt-3 max-h-64 divide-y divide-[var(--bp-border)]/50 overflow-y-auto pr-1 bp-scroll-touch">
                {[...history].sort((a, b) => Date.parse(b.completedAt) - Date.parse(a.completedAt)).slice(0, 12).map((item) => {
                  const label =
                    item.mode === 'rest'
                      ? 'Rest Set'
                      : item.mode === 'short_break'
                        ? 'Short Break'
                        : 'Long Break';
                  return (
                    <li key={item.id} className="flex items-center justify-between gap-2 py-2.5 text-xs">
                      <div>
                        <span className="font-semibold text-[#F4F8FF]">{label}</span>
                        <span className="ml-2 text-[var(--bp-muted)]">{formatTimeOfDay(item.completedAt)}</span>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <span className="font-semibold tabular-nums text-[var(--bp-accent)]">
                          {formatTimerSeconds(item.durationSeconds)}
                        </span>
                        <button
                          type="button"
                          onClick={() => replaySession(item)}
                          aria-label={`Replay ${label} for ${formatTimerSeconds(item.durationSeconds)}`}
                          className="bm-btn-secondary min-h-[40px] rounded-lg px-3 text-xs font-semibold"
                        >
                          Replay
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
