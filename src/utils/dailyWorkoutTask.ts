export interface DailyWorkoutTaskState {
  cycle: number;
  completedAt: string | null;
}

export const DAILY_WORKOUT_TASK_COOLDOWN_MS = 24 * 60 * 60 * 1000;

export const DAILY_WORKOUT_TASKS = [
  { title: 'Complete a full-body workout', description: 'Finish a planned session that works more than one muscle group.' },
  { title: 'Complete an upper-body workout', description: 'Finish a planned workout focused on your upper body.' },
  { title: 'Complete a lower-body workout', description: 'Finish a planned workout focused on your legs and lower body.' },
  { title: 'Complete a strength workout', description: 'Finish a strength session and mark it complete on your calendar.' },
  { title: 'Complete a conditioning workout', description: 'Finish a planned cardio or conditioning workout.' },
] as const;

export function advanceDailyWorkoutTask(
  state: DailyWorkoutTaskState | undefined,
  now = Date.now(),
): DailyWorkoutTaskState {
  if (!state) return { cycle: 0, completedAt: null };
  const cycle = Number.isSafeInteger(state.cycle) ? Math.max(0, state.cycle) : 0;
  if (!state.completedAt) return { cycle, completedAt: null };
  const completed = Date.parse(state.completedAt);
  if (!Number.isFinite(completed) || completed > now) return { cycle, completedAt: null };
  if (now - completed < DAILY_WORKOUT_TASK_COOLDOWN_MS) return { cycle, completedAt: state.completedAt };
  const rotations = Math.max(1, Math.floor((now - completed) / DAILY_WORKOUT_TASK_COOLDOWN_MS));
  return { cycle: cycle + rotations, completedAt: null };
}
