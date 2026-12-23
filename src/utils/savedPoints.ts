import type { HabitTip, WeeklyPointsSummary, WorkoutEntry } from '../types/workout';
import {
  getCompletedWorkoutDateKeys, POINTS_PER_COMPLETED_DAY, POINTS_PER_CHALLENGE_TASK,
  POINTS_PER_HABIT, RANK_UP_BONUS_POINTS,
} from './points';

export interface PointCheckpoint {
  total: number;
  seen: string[];
}

export function buildPointEvents(input: {
  entries: WorkoutEntry[];
  habitsByDate: Record<string, string[]>;
  activeHabits: HabitTip[];
  challengesByWeek: Record<string, string[]>;
  weekKey: string;
  summary: WeeklyPointsSummary;
}): Record<string, number> {
  const events: Record<string, number> = {};
  const add = (parts: string[], points: number) => { events[JSON.stringify(parts)] = points; };
  for (const date of getCompletedWorkoutDateKeys(input.entries)) add(['workout-day', date], POINTS_PER_COMPLETED_DAY);
  const habitIds = new Set(input.activeHabits.map((habit) => habit.id));
  for (const [date, ids] of Object.entries(input.habitsByDate)) {
    for (const id of new Set(ids)) if (habitIds.has(id)) add(['habit', date, id], POINTS_PER_HABIT);
  }
  for (const [week, ids] of Object.entries(input.challengesByWeek)) {
    for (const id of new Set(ids)) add(['challenge', week, id], POINTS_PER_CHALLENGE_TASK);
  }
  for (const challenge of input.summary.challenges) {
    if (challenge.completed) add(['challenge', input.weekKey, challenge.id], POINTS_PER_CHALLENGE_TASK);
  }
  for (const rank of input.summary.unlockedRankIds) add(['rank', rank], RANK_UP_BONUS_POINTS);
  return events;
}

export function advancePointCheckpoint(
  previous: PointCheckpoint | null,
  events: Record<string, number>,
  remoteTotal = 0,
): PointCheckpoint {
  const seen = new Set(previous?.seen ?? []);
  let total = previous?.total ?? 0;
  for (const [id, points] of Object.entries(events)) {
    if (!seen.has(id) && Number.isFinite(points) && points > 0) {
      seen.add(id);
      total += Math.floor(points);
    }
  }
  return { total: Math.max(total, Number.isFinite(remoteTotal) ? Math.max(0, Math.floor(remoteTotal)) : 0), seen: [...seen] };
}


export function getSavedPeriodPoints(seen: string[], weekKey: string, monthKey: string) {
  let weekly = 0;
  let monthly = 0;
  const weekStart = new Date(weekKey + 'T12:00:00');
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekEnd.getDate() + 7);
  for (const id of seen) {
    let parts: string[];
    try { parts = JSON.parse(id) as string[]; } catch { continue; }
    if (!Array.isArray(parts)) continue;
    const [kind, date] = parts;
    if (typeof date !== 'string') continue;
    const points = kind === 'workout-day' ? POINTS_PER_COMPLETED_DAY
      : kind === 'habit' ? POINTS_PER_HABIT
      : kind === 'challenge' ? POINTS_PER_CHALLENGE_TASK : 0;
    if (!points) continue;
    const day = new Date(date + 'T12:00:00');
    if (day >= weekStart && day < weekEnd) weekly += points;
    if (date.startsWith(monthKey)) monthly += points;
  }
  return { weekly, monthly };
}

export function readPointCheckpoint(key: string): PointCheckpoint | null {
  try {
    const value = JSON.parse(localStorage.getItem(key) || 'null');
    if (!value || !Number.isFinite(value.total) || value.total < 0 || !Array.isArray(value.seen)) return null;
    return { total: Math.floor(value.total), seen: value.seen.filter((id: unknown): id is string => typeof id === 'string') };
  } catch {
    return null;
  }
}

export function writePointCheckpoint(key: string, value: PointCheckpoint): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
