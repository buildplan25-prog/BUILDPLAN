import { Trophy, Zap, CheckCircle2, Dumbbell, Target, Check } from 'lucide-react';
import { DailyWorkoutChallenge } from './DailyWorkoutChallenge';

import {
  POINTS_PER_CHALLENGE_TASK,
  POINTS_PER_COMPLETED_DAY,
  POINTS_PER_HABIT,
  RANK_TIERS,
  RANK_UP_BONUS_POINTS,
} from '../utils/points';
import type { ChallengeDifficulty, RankTierId, WeeklyPointsSummary } from '../types/workout';

interface RankCardProps {
  weekLabel: string;
  summary: WeeklyPointsSummary;
  challengeDifficulty: ChallengeDifficulty;
  onChangeDifficulty: (difficulty: ChallengeDifficulty) => void;
  onToggleChallenge: (challengeId: string) => void;
  assignedDifficulty: ChallengeDifficulty;
  dailyWorkoutTask: { dateKey: string; cycle: number; completedAt: string | null; resetsAt: number };
  onCompleteDailyWorkoutTask: () => void;
}

const RANK_STYLE_CLASS: Record<RankTierId, string> = {
  rookie: 'bp-rank-rookie',
  bronze: 'bp-rank-bronze',
  silver: 'bp-rank-silver',
  gold: 'bp-rank-gold',
  platinum: 'bp-rank-platinum',
  diamond: 'bp-rank-diamond',
  elite: 'bp-rank-elite',
  master: 'bp-rank-master',
  grandmaster: 'bp-rank-grandmaster',
  champion: 'bp-rank-champion',
};

const DIFFICULTY_OPTIONS: Array<{ id: ChallengeDifficulty; label: string }> = [
  { id: 'easy', label: 'Easy' },
  { id: 'standard', label: 'Standard' },
  { id: 'pro', label: 'Pro' },
];

export function RankCard({
  weekLabel,
  summary,
  challengeDifficulty,
  assignedDifficulty,
  onChangeDifficulty,
  onToggleChallenge,
  dailyWorkoutTask,
  onCompleteDailyWorkoutTask,
}: RankCardProps) {
  const tierClass = RANK_STYLE_CLASS[summary.rank.id];
  const currentTierIdx = RANK_TIERS.findIndex((t) => t.id === summary.rank.id);
  const completedCount = summary.challenges.filter((c) => c.completed).length;

  return (
    <section
      aria-label="Rank progression and weekly workout challenges"
      className="bm-animate-summary bp-card space-y-5 rounded-2xl border p-4 sm:p-5"
    >
      {/* Top Rank Summary */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3.5">
          <div
            className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border ${tierClass}`}
          >
            <Trophy className="h-7 w-7" aria-hidden="true" />
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--bp-muted)]">
              Overall Rank · This Week: +{summary.weekPoints} pts
            </p>
            <div className="mt-0.5 flex flex-wrap items-baseline gap-2.5">
              <h2 className="text-xl font-extrabold tracking-tight text-[#F4F8FF]">
                {summary.rank.label}
              </h2>
              <span className="text-sm font-bold tabular-nums text-[var(--bp-accent)]">
                {summary.totalPoints} total pts
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[var(--bp-muted)]">
          <span className="inline-flex items-center gap-1.5" title="20 pts per completed workout day">
            <Dumbbell className="h-3.5 w-3.5 text-[var(--bp-accent)]" aria-hidden="true" />
            <span>
              Days (+{POINTS_PER_COMPLETED_DAY}):{' '}
              <strong className="tabular-nums text-[#F4F8FF]">+{summary.completedDayPoints}</strong>
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5" title="2 pts per completed daily habit">
            <CheckCircle2 className="h-3.5 w-3.5 text-[#22C55E]" aria-hidden="true" />
            <span>Habits (+{POINTS_PER_HABIT}): {' '}<strong className="tabular-nums text-[#F4F8FF]">+{summary.habitPoints}</strong></span>
          </span>
          <span className="inline-flex items-center gap-1.5" title="5 pts per weekly challenge task">
            <Target className="h-3.5 w-3.5 text-[#22C55E]" aria-hidden="true" />
            <span>
              Tasks (+{POINTS_PER_CHALLENGE_TASK}):{' '}
              <strong className="tabular-nums text-[#F4F8FF]">+{summary.challengePoints}</strong>
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5" title="10 bonus pts per rank unlocked">
            <Zap className="h-3.5 w-3.5 text-[#FDE047]" aria-hidden="true" />
            <span>
              Bonuses (+{RANK_UP_BONUS_POINTS}):{' '}
              <strong className="tabular-nums text-[#F4F8FF]">+{summary.rankBonusPoints}</strong>
            </span>
          </span>
        </div>
      </div>

      {/* Progress bar to next rank */}
      <div>
        <div className="mb-1.5 flex items-center justify-between text-xs">
          <span className="text-[var(--bp-muted)]">
            {summary.nextRank ? (
              <>
                <strong className="tabular-nums text-[#F4F8FF]">{summary.pointsToNext} pts</strong>{' '}
                to <strong className="text-[var(--bp-accent)]">{summary.nextRank.label}</strong>{' '}
                <span className="tabular-nums text-[var(--bp-muted)]">({summary.nextRank.minPoints} pts)</span>
              </>
            ) : (
              <strong className="text-[#FEF08A]">Champion rank reached — maximum tier!</strong>
            )}
          </span>
          <span className="font-semibold tabular-nums text-[var(--bp-accent)]">
            {summary.progressPercent}%
          </span>
        </div>

        <div
          role="progressbar"
          aria-label="Rank progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={summary.progressPercent}
          className="overflow-hidden rounded-full bg-[var(--bp-bg)]"
        >
          <svg
            className="bm-progress-load-reveal block h-2.5 w-full"
            viewBox="0 0 100 10"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="bp-rank-bar-grad" x1="0" y1="0" x2="100" y2="0" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="var(--bp-strong)" />
                <stop offset="40%" stopColor="var(--bp-accent)" />
                <stop offset="72%" stopColor="#8B5CF6" />
                <stop offset="100%" stopColor="#FACC15" />
              </linearGradient>
            </defs>
            <rect x="0" y="0" width="100" height="10" fill="var(--bp-bg)" />
            <rect
              className="bm-progress-bar-svg"
              x="0"
              y="0"
              width={summary.progressPercent}
              height="10"
              fill="url(#bp-rank-bar-grad)"
            />
          </svg>
        </div>

        {/* 9-Tier Rank Ladder: Bronze → Champion */}
        <div className="mt-3 grid grid-cols-3 gap-1.5 text-center text-[10px] font-semibold sm:grid-cols-5 lg:grid-cols-9">
          {RANK_TIERS.map((tier, idx) => {
            const unlocked = summary.unlockedRankIds.includes(tier.id) || (currentTierIdx >= 0 && idx <= currentTierIdx);
            const isCurrent = idx === currentTierIdx;
            return (
              <div
                key={tier.id}
                title={tier.label}
                className={`rounded-md border px-1 py-2 transition-colors ${
                  isCurrent
                    ? RANK_STYLE_CLASS[tier.id]
                    : unlocked
                      ? 'border-[var(--bp-border)] bg-[var(--bp-surface-hover)]/60 text-[#F4F8FF]'
                      : 'border-[var(--bp-surface)] bg-[var(--bp-bg)]/60 text-[var(--bp-muted)]'
                }`}
              >
                <span className="block truncate xl:hidden">{tier.shortLabel ?? tier.label}</span>
                <span className="hidden truncate xl:block">{tier.label}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Weekly Challenge Tasks (+5 pts each) */}
      <div className="border-t border-[var(--bp-border)]/60 pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="flex items-center gap-2 text-sm font-bold text-[#F4F8FF]">
              <CheckCircle2 className="h-4 w-4 text-[#22C55E]" aria-hidden="true" />
              <span>Weekly Workout Tasks ({weekLabel})</span>
            </h3>
            <p className="mt-0.5 text-[11px] text-[var(--bp-muted)]">
              {completedCount}/{summary.challenges.length} completed · +{POINTS_PER_CHALLENGE_TASK} pts each
              {challengeDifficulty !== assignedDifficulty && ' · Difficulty changes next week'}
            </p>
          </div>

          <div
            role="group"
            aria-label="Challenge difficulty for next week" title="Difficulty changes apply to the next week"
            className="inline-flex rounded-lg border border-[var(--bp-border)] bg-[var(--bp-bg)]/85 p-0.5"
          >
            {DIFFICULTY_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                aria-pressed={challengeDifficulty === opt.id}
                onClick={() => onChangeDifficulty(opt.id)}
                className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                  challengeDifficulty === opt.id
                    ? 'bg-[var(--bp-strong)] text-[#F4F8FF]'
                    : 'text-[var(--bp-muted)] hover:text-[#F4F8FF]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {summary.challenges.map((ch) => {
            const pct = ch.target > 0 ? Math.min(100, Math.round((ch.current / ch.target) * 100)) : 0;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => onToggleChallenge(ch.id)}
                aria-pressed={ch.completed}
                className={`group flex flex-col justify-between rounded-xl border p-3 text-left transition-all ${
                  ch.completed
                    ? 'border-[#22C55E]/55 bg-[#15803D]/20'
                    : 'border-[var(--bp-border)]/70 bg-[var(--bp-bg)]/65 hover:border-[var(--bp-accent)]/55 hover:bg-[var(--bp-surface)]'
                }`}
              >
                <div className="flex w-full items-start justify-between gap-2">
                  <div className="flex min-w-0 items-start gap-2">
                    <span
                      className={`mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded border ${
                        ch.completed
                          ? 'border-[#22C55E] bg-[#22C55E] text-[#03150A]'
                          : 'border-[var(--bp-accent)]/55 bg-[var(--bp-surface)]'
                      }`}
                    >
                      {ch.completed && <Check className="h-3 w-3 stroke-[3]" aria-hidden="true" />}
                    </span>
                    <div className="min-w-0">
                      <p
                        className={`text-xs font-bold leading-snug ${
                          ch.completed ? 'text-[#86EFAC]' : 'text-[#F4F8FF]'
                        }`}
                      >
                        {ch.title}
                      </p>
                      <p className="mt-0.5 text-[11px] leading-snug text-[var(--bp-muted)]">
                        {ch.description}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                      ch.completed
                        ? 'bg-[#22C55E]/25 text-[#86EFAC]'
                        : 'bg-[var(--bp-strong)]/25 text-[var(--bp-accent-light)]'
                    }`}
                  >
                    +{ch.points} pts
                  </span>
                </div>

                <div className="mt-2.5 flex items-center gap-2">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--bp-surface)]">
                    <svg className="block h-full w-full" viewBox="0 0 100 6" preserveAspectRatio="none" aria-hidden="true">
                      <rect
                        x="0"
                        y="0"
                        width={pct}
                        height="6"
                        fill={ch.completed ? '#22C55E' : 'var(--bp-accent)'}
                      />
                    </svg>
                  </div>
                  <span className="shrink-0 text-[10px] font-semibold tabular-nums text-[var(--bp-muted)]">
                    {ch.current}/{ch.target}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
        <DailyWorkoutChallenge task={dailyWorkoutTask} onComplete={onCompleteDailyWorkoutTask} />
      </div>
    </section>
  );
}
