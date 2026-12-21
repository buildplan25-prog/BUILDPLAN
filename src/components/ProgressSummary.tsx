import { Flame, CheckCircle2, CalendarDays } from 'lucide-react';
import type { ProgressStats } from '../types/workout';

interface ProgressSummaryProps {
  weekStats: ProgressStats;
  monthStats: ProgressStats;
  streakDays: number;
  isWeekComplete: boolean;
  monthLabel: string;
}

export function ProgressSummary({
  weekStats,
  monthStats,
  streakDays,
  isWeekComplete,
  monthLabel,
}: ProgressSummaryProps) {
  const weekPct = Math.max(0, Math.min(100, weekStats.percentage));
  const monthPct = Math.max(0, Math.min(100, monthStats.percentage));
  const ringRadius = 22;
  const ringCirc = 2 * Math.PI * ringRadius;
  const ringOffset = ringCirc * (1 - monthPct / 100);

  return (
    <section
      aria-label="Workout progress summary"
      className={`bm-animate-summary bp-card rounded-2xl border px-5 py-4 transition-shadow duration-300 ${
        isWeekComplete ? 'bm-week-complete-glow border-[#22C55E]/65' : ''
      }`}
    >
      <div className="grid gap-6 md:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)_minmax(0,0.85fr)] md:items-center">
        {/* Weekly Progress */}
        <div className="min-w-0">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="text-sm font-semibold text-[#F4F8FF]">Weekly progress</h2>
            <span className="text-sm font-semibold tabular-nums text-[var(--bp-accent)]">
              {weekPct}%
            </span>
          </div>

          <div
            role="progressbar"
            aria-label="Weekly workout completion"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={weekPct}
            className="mt-3 overflow-hidden rounded-full bg-[var(--bp-bg)]"
          >
            <svg
              className="bm-progress-load-reveal block h-3 w-full"
              viewBox="0 0 100 12"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="bm-week-bar-grad" x1="0" y1="0" x2="100" y2="0" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="var(--bp-strong)" />
                  <stop offset="52%" stopColor="var(--bp-accent)" />
                  <stop offset="100%" stopColor="#22C55E" />
                </linearGradient>
              </defs>
              <rect x="0" y="0" width="100" height="12" rx="6" fill="var(--bp-bg)" />
              <rect
                className="bm-progress-bar-svg"
                x="0"
                y="0"
                width={weekPct}
                height="12"
                rx="6"
                fill="url(#bm-week-bar-grad)"
              />
            </svg>
          </div>

          <p className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[var(--bp-muted)]">
            <span className="tabular-nums text-[#F2F6FA]">
              {weekStats.completed}/{weekStats.total} workouts completed
            </span>
            {weekStats.restTotal > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  {weekStats.restTotal} rest {weekStats.restTotal === 1 ? 'day' : 'days'}
                </span>
              </>
            )}
            {isWeekComplete && (
              <>
                <span aria-hidden="true" className="hidden sm:inline">·</span>
                <span className="font-semibold text-[#2ECC71]">Full week complete</span>
              </>
            )}
          </p>
        </div>

        {/* Monthly Completion */}
        <div className="flex items-center gap-4 border-t border-[var(--bp-border)]/60 pt-4 md:border-t-0 md:border-l md:pl-6 md:pt-0">
          <div className="relative h-14 w-14 shrink-0">
            <svg className="h-14 w-14 -rotate-90" viewBox="0 0 56 56" aria-hidden="true">
              <defs>
                <linearGradient id="bm-month-ring-grad" x1="0" y1="0" x2="56" y2="56" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="var(--bp-strong)" />
                  <stop offset="100%" stopColor="var(--bp-accent)" />
                </linearGradient>
              </defs>
              <circle cx="28" cy="28" r={ringRadius} fill="none" stroke="var(--bp-bg)" strokeWidth="5" />
              <circle
                className="bm-timer-ring-progress"
                cx="28"
                cy="28"
                r={ringRadius}
                fill="none"
                stroke="url(#bm-month-ring-grad)"
                strokeWidth="5"
                strokeLinecap="round"
                strokeDasharray={ringCirc}
                strokeDashoffset={ringOffset}
              />
            </svg>
            <span className="absolute inset-0 flex items-center justify-center text-xs font-semibold tabular-nums text-[#F2F6FA]">
              {monthPct}%
            </span>
          </div>
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-sm font-semibold text-[#F2F6FA]">
              <CalendarDays className="h-4 w-4 shrink-0 text-[var(--bp-accent)]" aria-hidden="true" />
              <span className="truncate">{monthLabel}</span>
            </p>
            <p className="mt-1 text-xs tabular-nums text-[var(--bp-muted)]">
              {monthStats.completed} of {monthStats.total} planned done
            </p>
          </div>
        </div>

        {/* Streak */}
        <div className="flex items-center justify-between gap-3 border-t border-[var(--bp-border-soft)] pt-4 md:block md:border-t-0 md:border-l md:pl-6 md:pt-0">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#F2F6FA]">
            {streakDays > 0 ? (
              <Flame className="h-4 w-4 shrink-0 text-[#2ECC71]" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--bp-accent)]" aria-hidden="true" />
            )}
            <span>Current streak</span>
          </div>
          <p className="mt-1 text-xl font-bold tabular-nums text-[#F2F6FA] md:mt-1.5">
            {streakDays} {streakDays === 1 ? 'day' : 'days'}
          </p>
        </div>
      </div>
    </section>
  );
}
