import type {
  ChallengeDifficulty,
  HabitTip,
  RankTierId,
  RankTierInfo,
  TimerSessionLog,
  WeeklyChallengeTask,
  WeeklyPointsSummary,
  WorkoutEntry,
} from '../types/workout';
import { buildWeekGrid, getWeekId } from './calendar';

export const POINTS_PER_COMPLETED_DAY = 20;
export const POINTS_PER_CHALLENGE_TASK = 5;
export const POINTS_PER_HABIT = 2;
export const RANK_UP_BONUS_POINTS = 10;

export const RANK_TIERS: RankTierInfo[] = [
  { id: 'bronze', label: 'Bronze', shortLabel: 'Brz', minPoints: 150, maxPoints: 249 },
  { id: 'silver', label: 'Silver', shortLabel: 'Slv', minPoints: 250, maxPoints: 349 },
  { id: 'gold', label: 'Gold', shortLabel: 'Gold', minPoints: 350, maxPoints: 499 },
  { id: 'platinum', label: 'Platinum', shortLabel: 'Plat', minPoints: 500, maxPoints: 699 },
  { id: 'diamond', label: 'Diamond', shortLabel: 'Dia', minPoints: 700, maxPoints: 949 },
  { id: 'elite', label: 'Elite', shortLabel: 'Elt', minPoints: 950, maxPoints: 1249 },
  { id: 'master', label: 'Master', shortLabel: 'Mst', minPoints: 1250, maxPoints: 1599 },
  { id: 'grandmaster', label: 'Grandmaster', shortLabel: 'GM', minPoints: 1600, maxPoints: 1999 },
  { id: 'champion', label: 'Champion', shortLabel: 'Chmp', minPoints: 2000, maxPoints: null },
];

export const ROOKIE_RANK: RankTierInfo = {
  id: 'rookie',
  label: 'Rookie',
  shortLabel: 'Rk',
  minPoints: 0,
  maxPoints: 149,
};

export const CHALLENGE_DIFFICULTY_TARGETS: Record<
  ChallengeDifficulty,
  { workouts: number; habitDays: number; strength: number; timerRounds: number; activeDays: number }
> = {
  easy: { workouts: 2, habitDays: 2, strength: 1, timerRounds: 3, activeDays: 3 },
  standard: { workouts: 3, habitDays: 4, strength: 2, timerRounds: 5, activeDays: 5 },
  pro: { workouts: 5, habitDays: 6, strength: 3, timerRounds: 8, activeDays: 6 },
};

export function getRankForPoints(points: number): {
  rank: RankTierInfo;
  nextRank: RankTierInfo | null;
  pointsToNext: number;
  progressPercent: number;
} {
  const safePts = Math.max(0, Math.floor(points));

  if (safePts < RANK_TIERS[0].minPoints) {
    const nextRank = RANK_TIERS[0];
    const progressPercent = Math.max(0, Math.min(100, Math.round((safePts / nextRank.minPoints) * 100)));
    return {
      rank: ROOKIE_RANK,
      nextRank,
      pointsToNext: nextRank.minPoints - safePts,
      progressPercent,
    };
  }

  let rankIndex = 0;
  for (let i = 0; i < RANK_TIERS.length; i++) {
    if (safePts >= RANK_TIERS[i].minPoints) {
      rankIndex = i;
    }
  }

  const rank = RANK_TIERS[rankIndex];
  const nextRank = rankIndex < RANK_TIERS.length - 1 ? RANK_TIERS[rankIndex + 1] : null;
  if (!nextRank) {
    return { rank, nextRank: null, pointsToNext: 0, progressPercent: 100 };
  }

  const span = nextRank.minPoints - rank.minPoints;
  const gained = safePts - rank.minPoints;
  const progressPercent = Math.max(0, Math.min(100, Math.round((gained / span) * 100)));

  return {
    rank,
    nextRank,
    pointsToNext: Math.max(0, nextRank.minPoints - safePts),
    progressPercent,
  };
}

/**
 * Counts unique calendar dates where ALL workout entries (excluding rest-only days)
 * are marked completed. Awards 20 points per day — never duplicated.
 */
export function getCompletedWorkoutDateKeys(entries: WorkoutEntry[]): Set<string> {
  const byDate = new Map<string, WorkoutEntry[]>();
  for (const entry of entries) {
    if (entry.isRestDay) continue;
    const list = byDate.get(entry.date);
    if (list) {
      list.push(entry);
    } else {
      byDate.set(entry.date, [entry]);
    }
  }

  const completedDates = new Set<string>();
  for (const [dateKey, dayEntries] of byDate.entries()) {
    if (dayEntries.length > 0 && dayEntries.every((e) => e.completed)) {
      completedDates.add(dateKey);
    }
  }
  return completedDates;
}

/**
 * Builds the weekly workout challenge list for the given week.
 * Each completed task grants exactly 5 points.
 */
export function buildWeeklyChallenges(params: {
  entries: WorkoutEntry[];
  habitsByDate: Record<string, string[]>;
  activeHabits: HabitTip[];
  timerHistory: TimerSessionLog[];
  anchorDate: Date;
  manuallyCompletedIds: string[];
  difficulty: ChallengeDifficulty;
  rotation?: number;
}): WeeklyChallengeTask[] {
  const {
    entries,
    habitsByDate,
    activeHabits,
    timerHistory,
    anchorDate,
    manuallyCompletedIds,
    difficulty,
    rotation = 0,
  } = params;

  const weekCells = buildWeekGrid(anchorDate);
  const weekKeys = new Set(weekCells.map((c) => c.dateKey));
  const completedWorkoutDates = getCompletedWorkoutDateKeys(entries);
  const manualSet = new Set(manuallyCompletedIds);
  const baseTargets = CHALLENGE_DIFFICULTY_TARGETS[difficulty];
  const targets = {
    workouts: Math.min(7, baseTargets.workouts + (rotation === 1 ? 1 : 0)),
    habitDays: Math.min(7, baseTargets.habitDays + (rotation === 2 ? 1 : 0)),
    strength: baseTargets.strength,
    timerRounds: baseTargets.timerRounds + (rotation === 1 ? 1 : 0),
    activeDays: Math.min(7, baseTargets.activeDays + (rotation === 2 ? 1 : 0)),
  };

  const weekWorkoutDays = Array.from(completedWorkoutDates).filter((d) => weekKeys.has(d)).length;

  const activeHabitIds = new Set(activeHabits.map((h) => h.id));
  const totalHabitCount = activeHabits.length;
  let fullHabitDays = 0;
  const activeDatesThisWeek = new Set<string>();

  for (const cell of weekCells) {
    if (completedWorkoutDates.has(cell.dateKey)) {
      activeDatesThisWeek.add(cell.dateKey);
    }
    const rawIds = habitsByDate[cell.dateKey] ?? [];
    const uniqueDone = new Set(rawIds.filter((id) => activeHabitIds.has(id)));
    if (uniqueDone.size > 0) {
      activeDatesThisWeek.add(cell.dateKey);
    }
    if (totalHabitCount > 0 && uniqueDone.size === totalHabitCount) {
      fullHabitDays += 1;
    }
  }

  let timerRoundsThisWeek = 0;
  for (const log of timerHistory) {
    const dayKey = log.completedAt.slice(0, 10);
    if (weekKeys.has(dayKey)) {
      timerRoundsThisWeek += 1;
    }
  }

  const strengthCount = entries.filter(
    (e) =>
      weekKeys.has(e.date) &&
      !e.isRestDay &&
      e.completed &&
      (e.title.toLowerCase().includes('strength') ||
        e.title.toLowerCase().includes('push') ||
        e.title.toLowerCase().includes('pull') ||
        e.title.toLowerCase().includes('upper') ||
        e.title.toLowerCase().includes('leg') ||
        e.title.toLowerCase().includes('chest') ||
        e.title.toLowerCase().includes('back') ||
        e.title.toLowerCase().includes('full') ||
        e.exercises.length >= 2),
  ).length;

  const tasks: Array<{
    id: string;
    title: string;
    description: string;
    target: number;
    current: number;
    autoTracked: boolean;
  }> = [
    {
      id: 'wk_workouts',
      title: `Complete ${targets.workouts} workout days`,
      description: 'Finish all planned exercises on a calendar day (+20 pts/day too).',
      target: targets.workouts,
      current: Math.min(targets.workouts, weekWorkoutDays),
      autoTracked: true,
    },
    {
      id: 'wk_habits',
      title: `Finish all daily habits on ${targets.habitDays} days`,
      description: 'Complete every habit item on your checklist.',
      target: targets.habitDays,
      current: Math.min(targets.habitDays, fullHabitDays),
      autoTracked: true,
    },
    {
      id: 'wk_strength',
      title: `Complete ${targets.strength} strength session${targets.strength > 1 ? 's' : ''}`,
      description: 'Log a workout with 2+ exercises or check off when done.',
      target: targets.strength,
      current: Math.min(targets.strength, strengthCount),
      autoTracked: false,
    },
    {
      id: 'wk_mobility',
      title: ['Complete a mobility or stretching session', 'Complete a recovery session', 'Complete a gentle flexibility session'][rotation % 3],
      description: ['Warm up, cool down, or stretch for 10+ minutes.', 'Complete a comfortable recovery session.', 'Spend time on gentle, comfortable stretches.'][rotation % 3],
      target: 1,
      current: manualSet.has('wk_mobility') ? 1 : 0,
      autoTracked: false,
    },
    {
      id: 'wk_timer',
      title: `Finish ${targets.timerRounds} rest timer rounds`,
      description: 'Use the Rest Timer page between sets.',
      target: targets.timerRounds,
      current: Math.min(targets.timerRounds, timerRoundsThisWeek),
      autoTracked: true,
    },
    {
      id: 'wk_consistency',
      title: `Stay active on ${targets.activeDays} days`,
      description: 'Complete a workout or at least one daily habit.',
      target: targets.activeDays,
      current: Math.min(targets.activeDays, activeDatesThisWeek.size),
      autoTracked: true,
    },
  ];

  const offset = rotation % tasks.length;
  return [...tasks.slice(offset), ...tasks.slice(0, offset)].map((t) => {
    const completed = manualSet.has(t.id) || t.current >= t.target;
    return {
      ...t,
      current: completed ? t.target : t.current,
      points: POINTS_PER_CHALLENGE_TASK,
      completed,
    };
  });
}

/**
 * Checks whether current base points + already-unlocked bonuses unlock any new rank tiers.
 * Grants +10 bonus points ONCE per newly unlocked rank tier (no duplicates).
 */
export function resolveUnlockedRanks(
  basePoints: number,
  previouslyUnlocked: RankTierId[],
): {
  unlockedRankIds: RankTierId[];
  newlyUnlocked: RankTierInfo[];
  rankBonusPoints: number;
} {
  const validTierIds = new Set(RANK_TIERS.map((t) => t.id));
  const unlockedSet = new Set<RankTierId>(previouslyUnlocked.filter((id) => validTierIds.has(id)));
  const newlyUnlocked: RankTierInfo[] = [];

  // Iterate cleanly until no further rank threshold is crossed after adding +10 bonus per rank.
  let changed = true;
  while (changed) {
    changed = false;
    const total = basePoints + unlockedSet.size * RANK_UP_BONUS_POINTS;
    for (const tier of RANK_TIERS) {
      if (!unlockedSet.has(tier.id) && total >= tier.minPoints) {
        unlockedSet.add(tier.id);
        newlyUnlocked.push(tier);
        changed = true;
      }
    }
  }

  const orderedIds = RANK_TIERS.filter((t) => unlockedSet.has(t.id)).map((t) => t.id);
  return {
    unlockedRankIds: orderedIds,
    newlyUnlocked,
    rankBonusPoints: orderedIds.length * RANK_UP_BONUS_POINTS,
  };
}

export function calculateGamificationSummary(params: {
  entries: WorkoutEntry[];
  habitsByDate: Record<string, string[]>;
  activeHabits: HabitTip[];
  timerHistory?: TimerSessionLog[];
  completedChallengesByWeek?: Record<string, string[]>;
  unlockedRanks?: RankTierId[];
  challengeDifficulty?: ChallengeDifficulty;
  challengeRotation?: number;
  anchorDate: Date;
}): WeeklyPointsSummary {
  const {
    entries,
    habitsByDate,
    activeHabits,
    timerHistory = [],
    completedChallengesByWeek = {},
    unlockedRanks = [],
    challengeDifficulty = 'standard',
    challengeRotation = 0,
    anchorDate,
  } = params;

  const weekId = getWeekId(anchorDate);
  const weekCells = buildWeekGrid(anchorDate);
  const weekKeys = new Set(weekCells.map((c) => c.dateKey));

  const completedDates = getCompletedWorkoutDateKeys(entries);
  const completedWorkoutDaysCount = completedDates.size;
  const completedDayPoints = completedWorkoutDaysCount * POINTS_PER_COMPLETED_DAY;

  const weekCompletedDaysCount = Array.from(completedDates).filter((d) => weekKeys.has(d)).length;

  const currentWeekManual = completedChallengesByWeek[weekId] ?? [];
  const challenges = buildWeeklyChallenges({
    entries,
    habitsByDate,
    activeHabits,
    timerHistory,
    anchorDate,
    manuallyCompletedIds: currentWeekManual,
    difficulty: challengeDifficulty,
    rotation: challengeRotation,
  });

  // Combine previously completed challenge task IDs across ALL weeks (plus auto-completed tasks for active week)
  const challengeIdsByWeek = new Map<string, Set<string>>();
  for (const [wk, ids] of Object.entries(completedChallengesByWeek)) {
    challengeIdsByWeek.set(wk, new Set(ids));
  }
  const activeWeekSet = challengeIdsByWeek.get(weekId) ?? new Set<string>();
  for (const ch of challenges) {
    if (ch.completed) activeWeekSet.add(ch.id);
  }
  challengeIdsByWeek.set(weekId, activeWeekSet);

  let totalChallengeCount = 0;
  for (const idSet of challengeIdsByWeek.values()) {
    totalChallengeCount += idSet.size;
  }

  const weeklyIds = new Set(challenges.map((ch) => ch.id));
  const weekCompletedChallengesCount = [...activeWeekSet].filter((id) => weeklyIds.has(id)).length;
  const challengePoints = totalChallengeCount * POINTS_PER_CHALLENGE_TASK;
  const habitIds = new Set(activeHabits.map((habit) => habit.id));
  const habitCounts = Object.entries(habitsByDate).map(([date, ids]) => ({
    date, count: new Set(ids.filter((id) => habitIds.has(id))).size,
  }));
  const habitPoints = habitCounts.reduce((sum, day) => sum + day.count, 0) * POINTS_PER_HABIT;
  const weekHabitPoints = habitCounts.filter((day) => weekKeys.has(day.date))
    .reduce((sum, day) => sum + day.count, 0) * POINTS_PER_HABIT;
  const basePoints = completedDayPoints + challengePoints + habitPoints;

  const { unlockedRankIds, rankBonusPoints } = resolveUnlockedRanks(basePoints, unlockedRanks);
  const totalPoints = basePoints + rankBonusPoints;
  const weekPoints =
    weekCompletedDaysCount * POINTS_PER_COMPLETED_DAY +
    activeWeekSet.size * POINTS_PER_CHALLENGE_TASK + weekHabitPoints;

  const { rank, nextRank, pointsToNext, progressPercent } = getRankForPoints(totalPoints);

  return {
    totalPoints,
    weekPoints,
    completedDayPoints,
    challengePoints,
    habitPoints,
    rankBonusPoints,
    completedWorkoutDaysCount,
    weekCompletedDaysCount,
    weekCompletedChallengesCount,
    rank,
    nextRank,
    pointsToNext,
    progressPercent,
    unlockedRankIds,
    challenges,
  };
}

export function computeLeaderboardMetrics(params: {
  entries: WorkoutEntry[];
  habitsByDate: Record<string, string[]>;
  activeHabits: HabitTip[];
  weeklyPoints: WeeklyPointsSummary;
  completedChallengesByWeek?: Record<string, string[]>;
  currentStreak: number;
  todayDate: Date;
}): {
  totalPoints: number;
  weeklyPoints: number;
  monthlyPoints: number;
  completedWorkouts: number;
  habitCompletions: number;
  currentStreak: number;
  weekKey: string;
  monthKey: string;
} {
  const { entries, habitsByDate, activeHabits, weeklyPoints, currentStreak, todayDate, completedChallengesByWeek = {} } = params;
  const weekKey = getWeekId(todayDate);
  const year = todayDate.getFullYear();
  const monthNum = String(todayDate.getMonth() + 1).padStart(2, '0');
  const monthKey = `${year}-${monthNum}`;

  const completedWorkoutDates = getCompletedWorkoutDateKeys(entries);
  const completedWorkouts = entries.filter((e) => !e.isRestDay && e.completed).length;

  const activeHabitIds = new Set(activeHabits.map((h) => h.id));
  let habitCompletions = 0;
  let monthlyHabitCount = 0;

  for (const [dateKey, ids] of Object.entries(habitsByDate)) {
    const uniqueValid = new Set(ids.filter((id) => activeHabitIds.has(id)));
    const count = uniqueValid.size;
    habitCompletions += count;
    if (dateKey.startsWith(monthKey)) monthlyHabitCount += count;
  }

  let monthlyWorkoutDays = 0;
  for (const d of completedWorkoutDates) {
    if (d.startsWith(monthKey)) monthlyWorkoutDays += 1;
  }

  let monthlyChallengeCount = 0;
  for (const [week, ids] of Object.entries(completedChallengesByWeek)) {
    for (const id of new Set(ids)) {
      const date = id.startsWith('day_') ? id.slice(4) : week;
      if (date.startsWith(monthKey)) monthlyChallengeCount += 1;
    }
  }

  // Monthly & weekly score reflect completed workout days (20 pts), weekly challenges, and habit activity (bounded safely).
  const safeWeeklyPoints = Math.max(
    0,
    Math.min(2000, weeklyPoints.weekPoints),
  );
  const safeMonthlyPoints = Math.max(
    0,
    Math.min(
      10000,
      monthlyWorkoutDays * POINTS_PER_COMPLETED_DAY +
        monthlyChallengeCount * POINTS_PER_CHALLENGE_TASK +
        Math.min(600, monthlyHabitCount * POINTS_PER_HABIT),
    ),
  );

  return {
    totalPoints: Math.max(0, Math.min(100000, Math.round(weeklyPoints.totalPoints))),
    weeklyPoints: Math.round(safeWeeklyPoints),
    monthlyPoints: Math.round(safeMonthlyPoints),
    completedWorkouts: Math.max(0, Math.min(5000, completedWorkouts)),
    habitCompletions: Math.max(0, Math.min(50000, habitCompletions)),
    currentStreak: Math.max(0, Math.min(3650, Math.round(currentStreak))),
    weekKey,
    monthKey,
  };
}
