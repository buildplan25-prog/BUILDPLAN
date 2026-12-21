import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Crown,
  Dumbbell,
  Flame,
  CheckCircle2,
  RefreshCw,
  Trophy,
  User as UserIcon,
  LogIn,
  WifiOff,
  MailCheck,
  ShieldCheck,
} from 'lucide-react';
import { loadLeaderboard } from '../firebase/dataService';
import type { LeaderboardEntry, LeaderboardFilter, RankTierId } from '../types/workout';

interface LeaderboardPageProps {
  isSignedIn: boolean;
  isOnline: boolean;
  isEmailVerified: boolean;
  currentUserId: string | null;
  myDisplayName: string;
  myAvatarUrl?: string;
  myRankId: RankTierId;
  myRankLabel: string;
  myMetrics: {
    totalPoints: number;
    weeklyPoints: number;
    monthlyPoints: number;
    completedWorkouts: number;
    habitCompletions: number;
    currentStreak: number;
    weekKey: string;
    monthKey: string;
  };
  syncVersion: number;
  onOpenSignIn: () => void;
}

const RANK_BADGE_CLASS: Record<RankTierId, string> = {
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

const FILTER_OPTIONS: Array<{ id: LeaderboardFilter; label: string }> = [
  { id: 'global', label: 'Global' },
  { id: 'weekly', label: 'Weekly' },
  { id: 'monthly', label: 'Monthly' },
  { id: 'all_time', label: 'All Time' },
];

function scoreForFilter(entry: LeaderboardEntry, filter: LeaderboardFilter): number {
  if (filter === 'weekly') return entry.weeklyPoints;
  if (filter === 'monthly') return entry.monthlyPoints;
  return entry.totalPoints;
}

function getPlaceStyle(place: number): string {
  if (place === 1) return 'bp-podium-gold';
  if (place === 2) return 'bp-podium-silver';
  return 'bp-podium-bronze';
}

function getPlaceMedal(place: number): string {
  if (place === 1) return '🥇';
  if (place === 2) return '🥈';
  return '🥉';
}

export function LeaderboardPage({
  isSignedIn,
  isOnline,
  isEmailVerified,
  currentUserId,
  myDisplayName,
  myAvatarUrl,
  myRankId,
  myRankLabel,
  myMetrics,
  syncVersion,
  onOpenSignIn,
}: LeaderboardPageProps) {
  const [filter, setFilter] = useState<LeaderboardFilter>('global');
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const hasEarnedPoints = myMetrics.totalPoints > 0;
  const canViewGlobal = isSignedIn && isOnline && hasEarnedPoints;

  const fetchStandings = useCallback(async () => {
    if (!canViewGlobal) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const data = await loadLeaderboard(50);
      setEntries(data);
    } catch {
      setErrorMsg('Unable to load the live Leaderboard right now. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [canViewGlobal]);

  useEffect(() => {
    void fetchStandings();
  }, [fetchStandings, syncVersion]);

  const rankedEntries = useMemo(() => {
    const filtered = entries.filter((entry) => {
      if (entry.totalPoints <= 0 || scoreForFilter(entry, filter) <= 0) return false;
      if (filter === 'weekly') return !entry.weekKey || entry.weekKey === myMetrics.weekKey;
      if (filter === 'monthly') return !entry.monthKey || entry.monthKey === myMetrics.monthKey;
      return true;
    });
    return [...filtered].sort((a, b) => {
      const diff = scoreForFilter(b, filter) - scoreForFilter(a, filter);
      if (diff !== 0) return diff;
      return b.completedWorkouts - a.completedWorkouts;
    });
  }, [entries, filter, myMetrics.weekKey, myMetrics.monthKey]);

  const myPositionIdx = currentUserId
    ? rankedEntries.findIndex((item) => item.userId === currentUserId)
    : -1;
  const myPositionLabel = !canViewGlobal
    ? 'Offline'
    : myPositionIdx >= 0
      ? `#${myPositionIdx + 1}`
      : 'Unranked';

  const topThree = rankedEntries.slice(0, 3);
  const myFilterPoints =
    filter === 'weekly'
      ? myMetrics.weeklyPoints
      : filter === 'monthly'
        ? myMetrics.monthlyPoints
        : myMetrics.totalPoints;

  if (!hasEarnedPoints) {
    return (
      <section className="bp-card rounded-2xl border p-8 text-center">
        <Trophy className="mx-auto h-9 w-9 text-[var(--bp-accent)]" aria-hidden="true" />
        <h1 className="mt-3 text-lg font-bold text-[#F4F8FF]">Leaderboard</h1>
        <p className="mt-2 text-sm text-[var(--bp-muted)]">
          Earn your first points to unlock the leaderboard.
        </p>
        {!isSignedIn && (
          <button type="button" onClick={onOpenSignIn} className="bm-btn-primary mt-4 rounded-lg px-4 py-2">
            Sign in / Sign up
          </button>
        )}
      </section>
    );
  }

  return (
    <div className="space-y-5">
      {/* Page Title & Filter Bar */}
      <section className="bm-animate-header bp-card flex flex-col gap-4 rounded-2xl border p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3.5">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[var(--bp-accent)]/55 bg-[var(--bp-surface)] text-[var(--bp-accent-light)] shadow-[0_0_20px_rgba(0,136,255,0.28)]">
            <Crown className="h-6 w-6" aria-hidden="true" />
          </span>
          <div>
            <h1 className="text-xl font-extrabold tracking-tight text-[#F4F8FF] sm:text-2xl">
              Leaderboard
            </h1>
            <p className="mt-0.5 text-xs text-[var(--bp-muted)] sm:text-sm">
              Real rankings powered by completed workouts, daily habits, and consistency streaks.
            </p>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2 sm:flex-nowrap">
          <div
            role="tablist"
            aria-label="Leaderboard timeframe"
            className="inline-flex shrink-0 flex-nowrap items-center rounded-xl border border-[var(--bp-border)] bg-[var(--bp-bg)]/90 p-1"
          >
            {FILTER_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                role="tab"
                aria-selected={filter === opt.id}
                onClick={() => setFilter(opt.id)}
                className={`min-h-[34px] whitespace-nowrap rounded-lg px-2.5 text-xs font-semibold transition-all sm:px-3 ${
                  filter === opt.id
                    ? 'bm-btn-primary'
                    : 'text-[var(--bp-muted)] hover:text-[#F4F8FF]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {canViewGlobal && (
            <button
              type="button"
              onClick={() => void fetchStandings()}
              disabled={loading}
              aria-label="Refresh leaderboard"
              className="bm-btn-secondary inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 text-[var(--bp-accent)] ${loading ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>Refresh</span>
            </button>
          )}
        </div>
      </section>

      {/* Highlighted My Position Card */}
      <section
        aria-label="My Position"
        className="bm-animate-summary bp-my-position-card rounded-2xl border p-5 backdrop-blur-xl"
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-3.5">
            <div className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-[var(--bp-accent)]/80 bg-[var(--bp-surface-2)] shadow-[0_0_20px_rgba(56,189,248,0.35)]">
              {myAvatarUrl ? (
                <img
                  src={myAvatarUrl}
                  alt=""
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              ) : (
                <UserIcon className="h-6 w-6 text-[var(--bp-accent-light)]" aria-hidden="true" />
              )}
            </div>

            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--bp-accent-light)]">
                My Position · {FILTER_OPTIONS.find((f) => f.id === filter)?.label}
              </p>
              <div className="mt-0.5 flex flex-wrap items-center gap-2">
                <h2 className="truncate text-lg font-extrabold text-[#F4F8FF]">
                  {isSignedIn ? myDisplayName || 'BUILDPLAN Athlete' : 'No account'}
                </h2>
                <span className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${RANK_BADGE_CLASS[myRankId]}`}>
                  {myRankLabel}
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-[var(--bp-accent)]/35 bg-[var(--bp-bg)]/75 px-3.5 py-2.5">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-[var(--bp-muted)]">My Rank</p>
              <p className="mt-0.5 text-lg font-extrabold tabular-nums text-[var(--bp-accent-light)]">{myPositionLabel}</p>
            </div>
            <div className="rounded-xl border border-[var(--bp-border)] bg-[var(--bp-bg)]/75 px-3.5 py-2.5">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-[var(--bp-muted)]">
                {filter === 'weekly' ? 'Week Pts' : filter === 'monthly' ? 'Month Pts' : 'Total Pts'}
              </p>
              <p className="mt-0.5 text-lg font-extrabold tabular-nums text-[#F4F8FF]">{myFilterPoints}</p>
            </div>
            <div className="rounded-xl border border-[var(--bp-border)] bg-[var(--bp-bg)]/75 px-3.5 py-2.5">
              <p className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-[var(--bp-muted)]">
                <Dumbbell className="h-3 w-3 text-[var(--bp-accent)]" aria-hidden="true" />
                Workouts
              </p>
              <p className="mt-0.5 text-lg font-extrabold tabular-nums text-[#F4F8FF]">
                {myMetrics.completedWorkouts}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--bp-border)] bg-[var(--bp-bg)]/75 px-3.5 py-2.5">
              <p className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-[var(--bp-muted)]">
                <Flame className="h-3 w-3 text-[#F59E0B]" aria-hidden="true" />
                Streak
              </p>
              <p className="mt-0.5 text-lg font-extrabold tabular-nums text-[#F4F8FF]">
                {myMetrics.currentStreak}d
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Offline / Guest Gate — zero fake rankings, zero private account exposure */}
      {!canViewGlobal && (!isSignedIn || !isOnline) && (
        <section className="bp-card rounded-2xl border p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[var(--bp-accent)]/40 bg-[var(--bp-surface)] text-[var(--bp-accent)]">
            <WifiOff className="h-7 w-7" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-lg font-extrabold text-[#F4F8FF]">
            {isSignedIn ? 'You are offline' : 'Sign in to join the Global Leaderboard'}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-[var(--bp-muted)]">
            {isSignedIn
              ? 'Reconnect to the internet to load live rankings. Your personal progress stays saved locally.'
              : 'Guest / offline mode keeps all your data private on this device. Sign in online to compete on real global rankings without sharing your email or personal metrics.'}
          </p>
          {!isSignedIn && (
            <button
              type="button"
              onClick={onOpenSignIn}
              className="bm-btn-primary mt-5 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-6 text-sm font-bold"
            >
              <LogIn className="h-4 w-4" aria-hidden="true" />
              <span>Sign in / Sign up</span>
            </button>
          )}
        </section>
      )}

      {/* Live Online Standings */}
      {canViewGlobal && (
        <>
          {!isEmailVerified && (
            <div className="flex items-start gap-2.5 rounded-xl border border-[var(--bp-accent)]/35 bg-[var(--bp-surface)]/75 px-4 py-3 text-xs text-[var(--bp-tint-text)]">
              <MailCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--bp-accent)]" aria-hidden="true" />
              <span>
                Verify your email address to publish your points and appear on the global Leaderboard.
              </span>
            </div>
          )}

          {errorMsg && (
            <div className="bp-card rounded-2xl border border-[var(--bp-accent)]/35 px-5 py-4 text-sm text-[var(--bp-tint-text)]">
              {errorMsg}
            </div>
          )}

          {!errorMsg && loading && rankedEntries.length === 0 && (
            <div className="grid gap-4 sm:grid-cols-3" aria-live="polite">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="h-40 animate-pulse rounded-2xl border border-[var(--bp-border)]/60 bg-[var(--bp-surface-2)]/70"
                />
              ))}
            </div>
          )}

          {!errorMsg && !loading && rankedEntries.length === 0 && (
            <div className="bp-card rounded-2xl border border-dashed border-[var(--bp-border)] px-6 py-10 text-center">
              <Trophy className="mx-auto h-9 w-9 text-[var(--bp-accent)]/75" aria-hidden="true" />
              <h2 className="mt-3 text-base font-bold text-[#F4F8FF]">
                No ranked athletes for this period yet
              </h2>
              <p className="mx-auto mt-1 max-w-md text-xs text-[var(--bp-muted)]">
                Complete a workout day or daily habit while signed in to claim 1st place. Incomplete workouts never earn points.
              </p>
            </div>
          )}

          {/* Top 3 Podium (real users only) */}
          {!errorMsg && topThree.length > 0 && (
            <section aria-label="Top 3 Athletes" className="grid gap-4 md:grid-cols-3">
              {topThree.map((entry, idx) => {
                const place = idx + 1;
                const isMe = entry.userId === currentUserId;
                return (
                  <article
                    key={entry.userId}
                    className={`rounded-2xl border p-5 backdrop-blur-xl transition-transform hover:-translate-y-0.5 ${getPlaceStyle(place)} ${
                      place === 1 ? 'md:order-2' : place === 2 ? 'md:order-1' : 'md:order-3'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-sm font-extrabold text-[#F4F8FF]">
                        <span aria-hidden="true">{getPlaceMedal(place)}</span>
                        <span>{place === 1 ? '1st Place' : place === 2 ? '2nd Place' : '3rd Place'}</span>
                      </span>
                      <span className={`rounded border px-2 py-0.5 text-[10px] font-semibold ${RANK_BADGE_CLASS[entry.rankId]}`}>
                        {entry.rankLabel}
                      </span>
                    </div>

                    <div className="mt-4 flex items-center gap-3">
                      <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[var(--bp-accent)]/55 bg-[var(--bp-surface-2)]">
                        {entry.avatarDataUrl ? (
                          <img
                            src={entry.avatarDataUrl}
                            alt=""
                            aria-hidden="true"
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <UserIcon className="h-5 w-5 text-[var(--bp-accent-light)]" aria-hidden="true" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-base font-extrabold text-[#F4F8FF]">
                          {entry.displayName}
                          {isMe && <span className="ml-1.5 text-xs font-semibold text-[var(--bp-accent)]">(You)</span>}
                        </p>
                        <p className="text-xl font-black tabular-nums text-[var(--bp-accent-light)]">
                          {scoreForFilter(entry, filter)}{' '}
                          <span className="text-xs font-semibold uppercase text-[var(--bp-muted)]">pts</span>
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 grid grid-cols-3 gap-2 border-t border-white/10 pt-3 text-center text-[11px]">
                      <div>
                        <p className="font-bold tabular-nums text-[#F4F8FF]">{entry.completedWorkouts}</p>
                        <p className="text-[var(--bp-muted)]">Workouts</p>
                      </div>
                      <div>
                        <p className="font-bold tabular-nums text-[#22C55E]">{entry.habitCompletions}</p>
                        <p className="text-[var(--bp-muted)]">Habits</p>
                      </div>
                      <div>
                        <p className="font-bold tabular-nums text-[#FDE047]">{entry.currentStreak}d</p>
                        <p className="text-[var(--bp-muted)]">Streak</p>
                      </div>
                    </div>
                  </article>
                );
              })}
            </section>
          )}

          {/* Full Standings Table */}
          {!errorMsg && rankedEntries.length > 0 && (
            <section aria-label="Full Standings" className="bp-card overflow-hidden rounded-2xl border">
              <div className="flex items-center justify-between border-b border-[var(--bp-border)]/60 px-5 py-3.5">
                <h2 className="text-sm font-extrabold text-[#F4F8FF]">
                  {FILTER_OPTIONS.find((f) => f.id === filter)?.label} Standings ({rankedEntries.length})
                </h2>
                <span className="inline-flex items-center gap-1.5 text-[11px] text-[var(--bp-muted)]">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#22C55E]" aria-hidden="true" />
                  Public names &amp; scores only
                </span>
              </div>

              <div className="overflow-x-auto bp-scroll-touch">
                <table className="w-full min-w-[600px] text-left text-sm">
                  <thead className="border-b border-[var(--bp-border)]/60 bg-[var(--bp-bg)]/65 text-[11px] font-semibold uppercase tracking-wider text-[var(--bp-muted)]">
                    <tr>
                      <th className="px-4 py-3">Pos</th>
                      <th className="px-4 py-3">Athlete</th>
                      <th className="px-4 py-3">Rank</th>
                      <th className="px-4 py-3 text-right">Points</th>
                      <th className="px-4 py-3 text-right">Workouts</th>
                      <th className="px-4 py-3 text-right">Habits</th>
                      <th className="px-4 py-3 text-right">Streak</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--bp-border)]/45">
                    {rankedEntries.map((entry, idx) => {
                      const place = idx + 1;
                      const isMe = entry.userId === currentUserId;
                      return (
                        <tr
                          key={entry.userId}
                          className={
                            isMe
                              ? 'bg-[var(--bp-surface-hover)]/55 shadow-[inset_3px_0_0_var(--bp-accent)]'
                              : 'transition-colors hover:bg-[var(--bp-surface)]/45'
                          }
                        >
                          <td className="px-4 py-3 font-extrabold tabular-nums text-[#F4F8FF]">
                            {place <= 3 ? (
                              <span className="inline-flex items-center gap-1">
                                <span aria-hidden="true">{getPlaceMedal(place)}</span>
                                {place}
                              </span>
                            ) : (
                              `#${place}`
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2.5">
                              <span className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[var(--bp-accent)]/40 bg-[var(--bp-surface-2)]">
                                {entry.avatarDataUrl ? (
                                  <img
                                    src={entry.avatarDataUrl}
                                    alt=""
                                    aria-hidden="true"
                                    referrerPolicy="no-referrer"
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  <UserIcon className="h-4 w-4 text-[var(--bp-accent-light)]" aria-hidden="true" />
                                )}
                              </span>
                              <span className="truncate font-semibold text-[#F4F8FF]">
                                {entry.displayName}
                                {isMe && <span className="ml-1.5 text-xs text-[var(--bp-accent)]">(You)</span>}
                              </span>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <span className={`inline-block rounded border px-2 py-0.5 text-[11px] font-semibold ${RANK_BADGE_CLASS[entry.rankId]}`}>
                              {entry.rankLabel}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right font-extrabold tabular-nums text-[var(--bp-accent-light)]">
                            {scoreForFilter(entry, filter)}
                          </td>
                          <td className="px-4 py-3 text-right tabular-nums text-[#F4F8FF]">
                            {entry.completedWorkouts}
                          </td>
                          <td className="px-4 py-3 text-right tabular-nums text-[#86EFAC]">
                            <span className="inline-flex items-center justify-end gap-1">
                              <CheckCircle2 className="h-3.5 w-3.5 text-[#22C55E]" aria-hidden="true" />
                              {entry.habitCompletions}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right tabular-nums text-[#FDE047]">
                            {entry.currentStreak}d
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
