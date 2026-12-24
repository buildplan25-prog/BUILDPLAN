import { useEffect, useState } from 'react';
import { Check, Clock3, Dumbbell } from 'lucide-react';
import { DAILY_WORKOUT_TASKS } from '../utils/workoutSchedule.js';

interface Props {
  task: { dateKey: string; cycle: number; completedAt: string | null; resetsAt: number };
  onComplete: () => void;
}
export function DailyWorkoutChallenge({ task, onComplete }: Props) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const update = () => setNow(Date.now());
    const timer = window.setInterval(update, 1000);
    window.addEventListener('focus', update);
    window.addEventListener('pageshow', update);
    document.addEventListener('visibilitychange', update);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', update);
      window.removeEventListener('pageshow', update);
      document.removeEventListener('visibilitychange', update);
    };
  }, []);
  const current = DAILY_WORKOUT_TASKS[task.cycle];
  const secondsLeft = Math.max(0, Math.ceil((task.resetsAt - now) / 1000));
  const hours = Math.floor(secondsLeft / 3600);
  const minutes = Math.floor((secondsLeft % 3600) / 60);
  const seconds = secondsLeft % 60;
  return (
    <div className="mt-4 rounded-xl border border-[var(--bp-accent)]/45 bg-[var(--bp-surface-2)]/80 p-3.5 sm:p-4">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--bp-accent)]/40 bg-[var(--bp-surface)] text-[var(--bp-accent)]">
          {task.completedAt ? <Check className="h-4 w-4" aria-hidden="true" /> : <Dumbbell className="h-4 w-4" aria-hidden="true" />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--bp-accent-light)]">24-hour workout task · +5 pts</p>
          <h4 className="mt-0.5 text-sm font-bold text-[#F4F8FF]">{current.title}</h4>
          <p className="mt-0.5 text-xs leading-relaxed text-[var(--bp-muted)]">{current.description}</p>
          <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--bp-accent-light)]" role="timer">
            <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
            {task.completedAt ? 'Completed · New task in ' : 'New task in '}
            {hours}h {String(minutes).padStart(2, '0')}m {String(seconds).padStart(2, '0')}s
          </p>
          {!task.completedAt && (
            <div><button type="button" onClick={onComplete} className="bm-btn-primary mt-2.5 min-h-9 rounded-lg px-3.5 text-xs font-bold">
              Mark workout task complete
            </button></div>
          )}
        </div>
      </div>
    </div>
  );
}
