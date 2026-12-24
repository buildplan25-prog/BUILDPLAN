import { useEffect, useState } from 'react';
import { Check, Clock3, Dumbbell } from 'lucide-react';
import { DAILY_WORKOUT_TASKS, DAILY_WORKOUT_TASK_COOLDOWN_MS, type DailyWorkoutTaskState } from '../utils/dailyWorkoutTask';

interface Props {
  task: DailyWorkoutTaskState;
  onComplete: () => void;
}

export function DailyWorkoutChallenge({ task, onComplete }: Props) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const update = () => setNow(Date.now());
    const timer = window.setInterval(update, 30000);
    window.addEventListener('focus', update);
    window.addEventListener('pageshow', update);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', update);
      window.removeEventListener('pageshow', update);
    };
  }, []);

  const current = DAILY_WORKOUT_TASKS[task.cycle % DAILY_WORKOUT_TASKS.length];
  const remaining = task.completedAt
    ? Math.max(0, DAILY_WORKOUT_TASK_COOLDOWN_MS - (now - Date.parse(task.completedAt)))
    : 0;
  const hours = Math.floor(remaining / 3600000);
  const minutes = Math.floor((remaining % 3600000) / 60000);

  return (
    <div className="mt-4 rounded-xl border border-[var(--bp-accent)]/45 bg-[var(--bp-surface-2)]/80 p-3.5 sm:p-4">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--bp-accent)]/40 bg-[var(--bp-surface)] text-[var(--bp-accent)]">
          {task.completedAt ? <Check className="h-4 w-4" aria-hidden="true" /> : <Dumbbell className="h-4 w-4" aria-hidden="true" />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--bp-accent-light)]">
            24-hour workout task · +5 pts
          </p>
          <h4 className="mt-0.5 text-sm font-bold text-[#F4F8FF]">{current.title}</h4>
          <p className="mt-0.5 text-xs leading-relaxed text-[var(--bp-muted)]">{current.description}</p>
          {task.completedAt ? (
            <p role="status" className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--bp-accent-light)]">
              <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
              New task in {hours}h {minutes}m
            </p>
          ) : (
            <button
              type="button"
              onClick={onComplete}
              className="bm-btn-primary mt-2.5 min-h-9 rounded-lg px-3.5 text-xs font-bold"
            >
              Mark workout task complete
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
