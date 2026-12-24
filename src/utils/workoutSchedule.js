// Bangladesh calendar boundaries are fixed at UTC+6.
const DAY_MS = 86400000;
const OFFSET_MS = 21600000;
export const DAILY_WORKOUT_TASKS = [
  { title: 'Complete a full-body workout', description: 'Finish a planned session that works more than one muscle group.' },
  { title: 'Complete an upper-body workout', description: 'Finish a planned workout focused on your upper body.' },
  { title: 'Complete a lower-body workout', description: 'Finish a planned workout focused on your legs and lower body.' },
  { title: 'Complete a strength workout', description: 'Finish a strength session and mark it complete on your calendar.' },
  { title: 'Complete a conditioning workout', description: 'Finish a planned cardio or conditioning workout.' },
];
/** @param {string} dateKey @param {string[]} completedIds
 * @param {{cycle: number, completedAt: string | null} | undefined} legacy */
export function getDailyWorkoutTask(dateKey, completedIds, legacy) {
  const midnightUtc = Date.parse(dateKey + 'T00:00:00Z');
  const dayNumber = Math.floor(midnightUtc / DAY_MS);
  const scheduledCycle = ((dayNumber % DAILY_WORKOUT_TASKS.length) + DAILY_WORKOUT_TASKS.length) % DAILY_WORKOUT_TASKS.length;
  const legacyToday = legacy?.completedAt && Number.isFinite(Date.parse(legacy.completedAt)) &&
    new Date(Date.parse(legacy.completedAt) + OFFSET_MS).toISOString().slice(0, 10) === dateKey;
  const cycle = legacyToday ? Math.max(0, legacy.cycle) % DAILY_WORKOUT_TASKS.length : scheduledCycle;
  const completedAt = completedIds.includes('day_' + dateKey)
    ? dateKey + 'T00:00:00+06:00' : legacyToday ? legacy.completedAt : null;
  return { dateKey, cycle, completedAt, resetsAt: midnightUtc + DAY_MS - OFFSET_MS };
}
/** @param {string} weekKey */
export function weeklyRotation(weekKey) {
  const weeks = Math.floor(Date.parse(weekKey + 'T00:00:00Z') / (7 * DAY_MS));
  return ((weeks % 3) + 3) % 3;
}
