import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateGamificationSummary,
  computeLeaderboardMetrics,
  getCompletedWorkoutDateKeys,
  getRankForPoints,
  POINTS_PER_CHALLENGE_TASK,
  POINTS_PER_COMPLETED_DAY,
  RANK_UP_BONUS_POINTS,
  resolveUnlockedRanks,
} from './points';
import { isSafeAvatarDataUrl } from './avatar';
import { parseDateKey } from './calendar';
import type { HabitTip, WorkoutEntry } from '../types/workout';

const HABITS: HabitTip[] = [
  { id: 'water', label: 'Drink water', detail: '' },
  { id: 'sleep', label: 'Sleep 8–10 hours', detail: '' },
  { id: 'warmup', label: 'Warm up', detail: '' },
  { id: 'recovery', label: 'Take recovery days', detail: '' },
];

test('point constants match exact BUILDPLAN rules', () => {
  assert.equal(POINTS_PER_CHALLENGE_TASK, 5);
  assert.equal(POINTS_PER_COMPLETED_DAY, 20);
  assert.equal(RANK_UP_BONUS_POINTS, 10);
});

test('getRankForPoints maps points accurately across Rookie and all 9 tiers up to Champion', () => {
  assert.equal(getRankForPoints(0).rank.id, 'rookie');
  assert.equal(getRankForPoints(0).nextRank?.id, 'bronze');
  assert.equal(getRankForPoints(149).rank.id, 'rookie');
  assert.equal(getRankForPoints(149).pointsToNext, 1);

  assert.equal(getRankForPoints(150).rank.id, 'bronze');
  assert.equal(getRankForPoints(249).rank.id, 'bronze');
  assert.equal(getRankForPoints(250).rank.id, 'silver');
  assert.equal(getRankForPoints(350).rank.id, 'gold');
  assert.equal(getRankForPoints(500).rank.id, 'platinum');
  assert.equal(getRankForPoints(700).rank.id, 'diamond');
  assert.equal(getRankForPoints(950).rank.id, 'elite');
  assert.equal(getRankForPoints(1250).rank.id, 'master');
  assert.equal(getRankForPoints(1600).rank.id, 'grandmaster');
  assert.equal(getRankForPoints(2000).rank.id, 'champion');
  assert.equal(getRankForPoints(2600).nextRank, null);
  assert.equal(getRankForPoints(2600).progressPercent, 100);
});

test('getCompletedWorkoutDateKeys awards 20 pts once per day with no duplicates', () => {
  const entries: WorkoutEntry[] = [
    {
      id: 'w1',
      date: '2026-12-14',
      title: 'Morning Push',
      exercises: [],
      notes: '',
      completed: true,
      isRestDay: false,
      createdAt: '',
      updatedAt: '',
    },
    {
      id: 'w2',
      date: '2026-12-14',
      title: 'Evening Cardio',
      exercises: [],
      notes: '',
      completed: true,
      isRestDay: false,
      createdAt: '',
      updatedAt: '',
    },
    {
      id: 'w3',
      date: '2026-12-15',
      title: 'Half done',
      exercises: [],
      notes: '',
      completed: true,
      isRestDay: false,
      createdAt: '',
      updatedAt: '',
    },
    {
      id: 'w4',
      date: '2026-12-15',
      title: 'Not done yet',
      exercises: [],
      notes: '',
      completed: false,
      isRestDay: false,
      createdAt: '',
      updatedAt: '',
    },
    {
      id: 'w5',
      date: '2026-12-16',
      title: 'Rest',
      exercises: [],
      notes: '',
      completed: true,
      isRestDay: true,
      createdAt: '',
      updatedAt: '',
    },
  ];
  const dates = getCompletedWorkoutDateKeys(entries);
  assert.equal(dates.size, 1);
  assert.equal(dates.has('2026-12-14'), true);
});

test('resolveUnlockedRanks grants +10 bonus once per newly unlocked rank tier', () => {
  const first = resolveUnlockedRanks(150, []);
  assert.deepEqual(first.unlockedRankIds, ['bronze']);
  assert.equal(first.newlyUnlocked.length, 1);
  assert.equal(first.rankBonusPoints, 10);

  // Already unlocked bronze -> no duplicate bonus!
  const repeat = resolveUnlockedRanks(150, first.unlockedRankIds);
  assert.equal(repeat.newlyUnlocked.length, 0);
  assert.equal(repeat.rankBonusPoints, 10);

  // Chain unlock: 240 base + 10 bronze bonus = 250 -> Silver unlocks (+10 bonus -> 260)!
  const chain = resolveUnlockedRanks(240, ['bronze']);
  assert.deepEqual(chain.unlockedRankIds, ['bronze', 'silver']);
  assert.equal(chain.newlyUnlocked.length, 1);
  assert.equal(chain.newlyUnlocked[0].id, 'silver');
  assert.equal(chain.rankBonusPoints, 20);
});

test('calculateGamificationSummary combines 20pt days, 5pt challenges, and 10pt rank bonuses', () => {
  const anchor = parseDateKey('2026-12-20'); // Week Dec 14 - Dec 20
  const entries: WorkoutEntry[] = [
    {
      id: 'w1',
      date: '2026-12-14',
      title: 'Upper Body',
      exercises: [{ id: 'e1', name: 'Push-ups', setsReps: '3×12' }],
      notes: '',
      completed: true,
      createdAt: '',
      updatedAt: '',
    },
    {
      id: 'w2',
      date: '2026-12-15',
      title: 'Legs',
      exercises: [{ id: 'e2', name: 'Squats', setsReps: '3×15' }],
      notes: '',
      completed: true,
      createdAt: '',
      updatedAt: '',
    },
  ];
  const summary = calculateGamificationSummary({
    entries,
    habitsByDate: { '2026-12-14': ['water'] },
    activeHabits: HABITS,
    completedChallengesByWeek: { '2026-12-14': ['wk_mobility'] },
    unlockedRanks: [],
    challengeDifficulty: 'easy',
    anchorDate: anchor,
  });

  // 2 completed days = 40 pts
  assert.equal(summary.completedDayPoints, 40);
  // Easy difficulty: wk_workouts (2/2), wk_mobility (manual) => at least 2 challenges done (10 pts)
  assert.ok(summary.challengePoints >= 10);
  assert.equal(summary.rank.id, 'rookie');
  assert.equal(summary.totalPoints, summary.completedDayPoints + summary.challengePoints + summary.habitPoints + summary.rankBonusPoints);
});

test('isSafeAvatarDataUrl allows bounded image data URLs and blocks unsafe schemes', () => {
  assert.equal(isSafeAvatarDataUrl('data:image/png;base64,iVBORw0KGgo='), true);
  assert.equal(isSafeAvatarDataUrl('data:image/webp;base64,UklGRh4='), true);
  assert.equal(isSafeAvatarDataUrl('data:image/svg+xml;base64,PHN2Zz4='), false);
  assert.equal(isSafeAvatarDataUrl('javascript:alert(1)'), false);
  assert.equal(isSafeAvatarDataUrl('https://evil.example/a.png'), false);
  assert.equal(isSafeAvatarDataUrl(''), false);
});

test('computeLeaderboardMetrics ignores incomplete workouts and computes week/month keys', () => {
  const today = parseDateKey('2026-12-20');
  const entries: WorkoutEntry[] = [
    { id: 'w1', date: '2026-12-19', title: 'Done', exercises: [], notes: '', completed: true, createdAt: '', updatedAt: '' },
    { id: 'w2', date: '2026-12-20', title: 'Incomplete', exercises: [], notes: '', completed: false, createdAt: '', updatedAt: '' },
    { id: 'w3', date: '2026-12-18', title: 'Rest', exercises: [], notes: '', completed: true, isRestDay: true, createdAt: '', updatedAt: '' },
  ];
  const summary = calculateGamificationSummary({
    entries,
    habitsByDate: { '2026-12-20': ['water', 'sleep'] },
    activeHabits: HABITS,
    anchorDate: today,
  });
  const metrics = computeLeaderboardMetrics({
    entries,
    habitsByDate: { '2026-12-20': ['water', 'sleep', 'unknown'] },
    activeHabits: HABITS,
    weeklyPoints: summary,
    currentStreak: 3,
    todayDate: today,
  });
  assert.equal(metrics.completedWorkouts, 1);
  assert.equal(metrics.habitCompletions, 2);
  assert.equal(metrics.currentStreak, 3);
  assert.equal(metrics.weekKey, '2026-12-14');
  assert.equal(metrics.monthKey, '2026-12');
  assert.ok(metrics.weeklyPoints >= 24);
  assert.ok(metrics.monthlyPoints >= 24);
});

test('completed habits earn leaderboard points once per day', () => {
  const today = parseDateKey('2026-12-20');
  const habitsByDate = { '2026-12-20': ['water', 'water', 'unknown'] };
  const summary = calculateGamificationSummary({
    entries: [], habitsByDate, activeHabits: HABITS, anchorDate: today,
  });
  assert.equal(summary.habitPoints, 2);
  const metrics = computeLeaderboardMetrics({
    entries: [], habitsByDate, activeHabits: HABITS, weeklyPoints: summary,
    currentStreak: 0, todayDate: today,
  });
  assert.ok(metrics.totalPoints >= 2);
  assert.ok(metrics.weeklyPoints >= 2);
  assert.ok(metrics.monthlyPoints >= 2);
});