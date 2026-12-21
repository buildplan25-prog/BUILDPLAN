import { useEffect, useRef, useState } from 'react';
import { Play, Pause, RotateCcw, Volume2, VolumeX, BellOff } from 'lucide-react';
import { formatTimerSeconds } from '../utils/calendar';

interface RestTimerProps {
  defaultSeconds?: number;
  externalTrigger?: { seconds: number; nonce: number } | null;
  onDefaultChange?: (seconds: number) => void;
}

const PRESETS = [30, 60, 75, 90, 120] as const;
const ALARM_DURATION_MS = 5000;

export function RestTimer({
  defaultSeconds = 60,
  externalTrigger,
  onDefaultChange,
}: RestTimerProps) {
  const safeDefault = Math.max(5, Math.min(3600, Math.round(defaultSeconds)));
  const [duration, setDuration] = useState<number>(safeDefault);
  const [remaining, setRemaining] = useState<number>(safeDefault);
  const [customMinutes, setCustomMinutes] = useState<string>(String(Math.floor(safeDefault / 60)));
  const [customSeconds, setCustomSeconds] = useState<string>(String(safeDefault % 60));
  const [isRunning, setIsRunning] = useState(false);
  const [isAlarmActive, setIsAlarmActive] = useState(false);
  const [alarmSecondsLeft, setAlarmSecondsLeft] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(true);

  const soundRef = useRef(soundEnabled);
  soundRef.current = soundEnabled;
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

      // Repeating 5-second rhythmic alert chime (5 bursts of 2 crisp tones)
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
      // Ignore autoplay blocks gracefully; visual alarm still runs for 5 seconds.
    }
  };

  useEffect(() => {
    return () => {
      stopAlarm();
    };
  }, []);

  useEffect(() => {
    if (!externalTrigger) return;
    stopAlarm();
    const clamped = Math.max(5, Math.min(3600, Math.round(externalTrigger.seconds)));
    setDuration(clamped);
    setRemaining(clamped);
    setCustomMinutes(String(Math.floor(clamped / 60)));
    setCustomSeconds(String(clamped % 60));
    setIsRunning(true);
  }, [externalTrigger]);

  useEffect(() => {
    if (!isRunning) return;
    const interval = window.setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          setIsRunning(false);
          startFiveSecondAlarm();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [isRunning]);

  const applyDuration = (seconds: number, notifyParent = true) => {
    const clamped = Math.max(5, Math.min(3600, Math.round(seconds)));
    stopAlarm();
    setIsRunning(false);
    setDuration(clamped);
    setRemaining(clamped);
    setCustomMinutes(String(Math.floor(clamped / 60)));
    setCustomSeconds(String(clamped % 60));
    if (notifyParent && onDefaultChange) onDefaultChange(clamped);
  };

  const handleApplyCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const mins = Math.max(0, Math.min(60, Number.parseInt(customMinutes || '0', 10) || 0));
    const secs = Math.max(0, Math.min(59, Number.parseInt(customSeconds || '0', 10) || 0));
    const total = Math.max(5, Math.min(3600, mins * 60 + secs));
    applyDuration(total, true);
  };

  const toggleRun = () => {
    if (isAlarmActive) {
      stopAlarm();
    }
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

  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  const fraction = duration > 0 ? remaining / duration : 0;
  const dashOffset = circumference * (1 - fraction);

  return (
    <section
      id="timer-section"
      aria-label="Rest timer"
      className={`bp-card rounded-2xl border p-5 transition-shadow duration-300 ${
        isAlarmActive
          ? 'bm-week-complete-glow border-[#22C55E]'
          : remaining === 0
            ? 'border-[#22C55E]/70'
            : ''
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-[#F2F6FA]">Rest timer</h2>
          <p className="text-xs text-[var(--bp-muted)]">Any duration · 5s finish alarm</p>
        </div>
        <button
          type="button"
          onClick={() => setSoundEnabled((v) => !v)}
          aria-label={soundEnabled ? 'Mute timer alarm' : 'Enable timer alarm'}
          aria-pressed={soundEnabled}
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[var(--bp-muted)] transition-colors hover:bg-[#1A2330] hover:text-[#F2F6FA]"
        >
          {soundEnabled ? (
            <Volume2 className="h-4 w-4" aria-hidden="true" />
          ) : (
            <VolumeX className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Ring Display */}
      <div className="mt-4 flex flex-col items-center">
        <div className={`relative h-32 w-32 ${isAlarmActive ? 'bm-pulse-complete' : ''}`}>
          <svg className="h-32 w-32 -rotate-90" viewBox="0 0 120 120" aria-hidden="true">
            <defs>
              <linearGradient id="bm-timer-grad" x1="0" y1="0" x2="120" y2="120" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="var(--bp-strong)" />
                <stop offset="55%" stopColor="var(--bp-accent)" />
                <stop offset="100%" stopColor="#22C55E" />
              </linearGradient>
            </defs>
            <circle cx="60" cy="60" r={radius} fill="none" stroke="var(--bp-bg)" strokeWidth="8" />
            <circle
              className="bm-timer-ring-progress"
              cx="60"
              cy="60"
              r={radius}
              fill="none"
              stroke={isAlarmActive || remaining === 0 ? '#2ECC71' : 'url(#bm-timer-grad)'}
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span
              aria-live="off"
              className={`text-3xl font-bold tabular-nums ${
                isAlarmActive || remaining === 0 ? 'text-[#2ECC71]' : 'text-[#F2F6FA]'
              }`}
            >
              {formatTimerSeconds(remaining)}
            </span>
            <span className="mt-0.5 text-[11px] font-medium text-[var(--bp-muted)]">
              {isAlarmActive
                ? `Alarm (${alarmSecondsLeft}s)`
                : remaining === 0
                  ? 'Time is up'
                  : isRunning
                    ? 'Resting'
                    : 'Ready'}
            </span>
          </div>
        </div>

        {/* Stop alarm button when 5s finish sound is active */}
        {isAlarmActive && (
          <button
            type="button"
            onClick={stopAlarm}
            className="mt-3 inline-flex min-h-[36px] w-full items-center justify-center gap-2 rounded-lg border border-[#2ECC71] bg-[#1B8A4E]/30 px-3 text-xs font-semibold text-[#F2F6FA] hover:bg-[#1B8A4E]/45"
          >
            <BellOff className="h-3.5 w-3.5" aria-hidden="true" />
            Stop 5s alarm
          </button>
        )}

        {/* Presets */}
        <div className="mt-4 grid w-full grid-cols-5 gap-1.5" role="group" aria-label="Rest timer presets">
          {PRESETS.map((secs) => (
            <button
              key={secs}
              type="button"
              onClick={() => applyDuration(secs)}
              aria-pressed={duration === secs}
              className={`min-h-[34px] rounded-lg border text-[11px] font-semibold tabular-nums transition-colors ${
                duration === secs
                  ? 'border-[var(--bp-accent)] bg-[var(--bp-strong)]/25 text-[#F2F6FA]'
                  : 'border-[var(--bp-border-soft)] bg-[var(--bp-bg)] text-[var(--bp-muted)] hover:text-[#F2F6FA]'
              }`}
            >
              {secs >= 120 ? '2m' : `${secs}s`}
            </button>
          ))}
        </div>

        {/* Custom timer setter */}
        <form onSubmit={handleApplyCustom} className="mt-2.5 flex w-full items-center gap-2">
          <div className="flex min-w-0 flex-1 items-center gap-1.5">
            <input
              type="number"
              min={0}
              max={60}
              value={customMinutes}
              onChange={(e) => setCustomMinutes(e.target.value)}
              aria-label="Custom timer minutes"
              className="w-full min-w-0 rounded-lg border border-[var(--bp-border-soft)] bg-[var(--bp-bg)] px-2.5 py-1.5 text-center text-xs tabular-nums text-[#F2F6FA] focus:border-[var(--bp-accent)] focus:outline-none"
            />
            <span className="text-xs text-[var(--bp-muted)]">m</span>
            <input
              type="number"
              min={0}
              max={59}
              value={customSeconds}
              onChange={(e) => setCustomSeconds(e.target.value)}
              aria-label="Custom timer seconds"
              className="w-full min-w-0 rounded-lg border border-[var(--bp-border-soft)] bg-[var(--bp-bg)] px-2.5 py-1.5 text-center text-xs tabular-nums text-[#F2F6FA] focus:border-[var(--bp-accent)] focus:outline-none"
            />
            <span className="text-xs text-[var(--bp-muted)]">s</span>
          </div>
          <button
            type="submit"
            className="bm-btn-secondary min-h-[34px] shrink-0 whitespace-nowrap rounded-lg px-3 text-xs font-semibold"
          >
            Set
          </button>
        </form>

        {/* Actions */}
        <div className="mt-3 flex w-full items-center gap-2">
          <button
            type="button"
            onClick={toggleRun}
            className="bm-btn-primary inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold"
          >
            {isRunning ? (
              <>
                <Pause className="h-4 w-4" aria-hidden="true" />
                Pause
              </>
            ) : (
              <>
                <Play className="h-4 w-4" aria-hidden="true" />
                {remaining === 0 ? 'Restart' : 'Start'}
              </>
            )}
          </button>
          <button
            type="button"
            onClick={reset}
            aria-label="Reset rest timer"
            className="bm-btn-secondary inline-flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-lg"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}
