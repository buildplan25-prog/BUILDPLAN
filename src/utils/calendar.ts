import { WEEKLY_ROUTINE_TEMPLATE } from '../data/routineTemplate';
import { isSafeAvatarDataUrl } from './avatar';
import type {
  BuildModeState,
  CalendarCell,
  ChallengeDifficulty,
  WeeklyChallengePlan,
  DailyRoutineTask,
  DayStatus,
  Exercise,
  NotificationSettings,
  ProgressStats,
  RankAchievementRecord,
  RankTierId,
  RoutineCategory,
  TimerMode,
  TimerSessionLog,
  WorkoutEntry,
} from '../types/workout';

export const STORAGE_KEY = 'buildmode_state_v1';
export const MAX_TEXT_LENGTH = 500;
export const MAX_TITLE_LENGTH = 100;
export const MAX_EXERCISES_PER_ENTRY = 30;
export const MAX_ENTRIES = 1000;

export function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function formatDateKey(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

const DHAKA_OFFSET_MS = 6 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export function formatDhakaDateKey(date = new Date()): string {
  return new Date(date.getTime() + DHAKA_OFFSET_MS).toISOString().slice(0, 10);
}

export function millisecondsUntilDhakaMidnight(now = Date.now()): number {
  const dhakaWallClock = now + DHAKA_OFFSET_MS;
  const nextUtcDay = (Math.floor(dhakaWallClock / DAY_MS) + 1) * DAY_MS;
  return Math.max(1, nextUtcDay - DHAKA_OFFSET_MS - now);
}

export function parseDateKey(dateKey: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!match) {
    throw new Error(`Invalid date key: ${dateKey}`);
  }
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  return new Date(year, month, day, 12, 0, 0, 0);
}

/**
 * Returns 0 for Monday through 6 for Sunday.
 */
export function getMondayWeekdayIndex(date: Date): number {
  const jsDay = date.getDay();
  return (jsDay + 6) % 7;
}

export function getStartOfWeek(date: Date): Date {
  const offset = getMondayWeekdayIndex(date);
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() - offset, 12, 0, 0, 0);
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days, 12, 0, 0, 0);
}

export function addMonths(date: Date, months: number): Date {
  const targetMonth = date.getMonth() + months;
  return new Date(date.getFullYear(), targetMonth, 1, 12, 0, 0, 0);
}

export function getWeekId(date: Date): string {
  return formatDateKey(getStartOfWeek(date));
}

export function buildMonthGrid(anchorDate: Date, todayKey: string = formatDateKey(new Date())): CalendarCell[] {
  const year = anchorDate.getFullYear();
  const month = anchorDate.getMonth();
  const firstOfMonth = new Date(year, month, 1, 12, 0, 0, 0);
  const lastOfMonth = new Date(year, month + 1, 0, 12, 0, 0, 0);

  const gridStart = getStartOfWeek(firstOfMonth);
  const lastWeekday = getMondayWeekdayIndex(lastOfMonth);
  const trailingDays = 6 - lastWeekday;
  const gridEnd = addDays(lastOfMonth, trailingDays);

  const cells: CalendarCell[] = [];
  let cursor = gridStart;
  while (cursor.getTime() <= gridEnd.getTime()) {
    const key = formatDateKey(cursor);
    cells.push({
      dateKey: key,
      year: cursor.getFullYear(),
      month: cursor.getMonth(),
      day: cursor.getDate(),
      weekdayIndex: getMondayWeekdayIndex(cursor),
      isCurrentMonth: cursor.getMonth() === month && cursor.getFullYear() === year,
      isToday: key === todayKey,
    });
    cursor = addDays(cursor, 1);
  }
  return cells;
}

export function buildWeekGrid(anchorDate: Date, todayKey: string = formatDateKey(new Date())): CalendarCell[] {
  const weekStart = getStartOfWeek(anchorDate);
  const activeMonth = anchorDate.getMonth();
  const activeYear = anchorDate.getFullYear();

  const cells: CalendarCell[] = [];
  for (let i = 0; i < 7; i++) {
    const d = addDays(weekStart, i);
    const key = formatDateKey(d);
    cells.push({
      dateKey: key,
      year: d.getFullYear(),
      month: d.getMonth(),
      day: d.getDate(),
      weekdayIndex: i,
      isCurrentMonth: d.getMonth() === activeMonth && d.getFullYear() === activeYear,
      isToday: key === todayKey,
    });
  }
  return cells;
}

export function formatMonthHeading(date: Date): string {
  return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

export function formatWeekRangeHeading(anchorDate: Date): string {
  const start = getStartOfWeek(anchorDate);
  const end = addDays(start, 6);
  const startMonth = start.toLocaleDateString('en-US', { month: 'short' });
  const endMonth = end.toLocaleDateString('en-US', { month: 'short' });
  const startDay = start.getDate();
  const endDay = end.getDate();
  const endYear = end.getFullYear();

  if (start.getFullYear() !== end.getFullYear()) {
    return `${startMonth} ${startDay}, ${start.getFullYear()} – ${endMonth} ${endDay}, ${endYear}`;
  }
  if (start.getMonth() === end.getMonth()) {
    return `${startMonth} ${startDay} – ${endDay}, ${endYear}`;
  }
  return `${startMonth} ${startDay} – ${endMonth} ${endDay}, ${endYear}`;
}

export function formatDayHeading(dateKey: string): string {
  const date = parseDateKey(dateKey);
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatShortHabitDate(dateKey: string, todayKey: string = formatDateKey(new Date())): string {
  if (dateKey === todayKey) return 'Today';
  const today = parseDateKey(todayKey);
  const tomorrowKey = formatDateKey(addDays(today, 1));
  if (dateKey === tomorrowKey) return 'Tomorrow';
  const yesterdayKey = formatDateKey(addDays(today, -1));
  if (dateKey === yesterdayKey) return 'Yesterday';
  const date = parseDateKey(dateKey);
  return date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

export function getEntriesForDate(entries: WorkoutEntry[], dateKey: string): WorkoutEntry[] {
  return entries.filter((entry) => entry.date === dateKey);
}

export function getDayStatus(dayEntries: WorkoutEntry[]): DayStatus {
  if (dayEntries.length === 0) return 'empty';
  const activeWorkouts = dayEntries.filter((e) => !e.isRestDay);
  if (activeWorkouts.length === 0) {
    return dayEntries.every((e) => e.completed) ? 'rest-completed' : 'rest';
  }
  return activeWorkouts.every((e) => e.completed) ? 'completed' : 'planned';
}

export function calculateProgress(entries: WorkoutEntry[]): ProgressStats {
  const active = entries.filter((e) => !e.isRestDay);
  const rest = entries.filter((e) => Boolean(e.isRestDay));
  const completed = active.filter((e) => e.completed).length;
  const restCompleted = rest.filter((e) => e.completed).length;
  const total = active.length;
  const restTotal = rest.length;

  const percentage =
    total > 0
      ? Math.round((completed / total) * 100)
      : restTotal > 0
        ? Math.round((restCompleted / restTotal) * 100)
        : 0;

  return { total, completed, restTotal, restCompleted, percentage };
}

export function getWeekProgress(entries: WorkoutEntry[], anchorDate: Date): ProgressStats {
  const weekKeys = new Set(buildWeekGrid(anchorDate).map((c) => c.dateKey));
  const weekEntries = entries.filter((e) => weekKeys.has(e.date));
  return calculateProgress(weekEntries);
}

export function getMonthProgress(entries: WorkoutEntry[], anchorDate: Date): ProgressStats {
  const prefix = `${anchorDate.getFullYear()}-${pad2(anchorDate.getMonth() + 1)}-`;
  const monthEntries = entries.filter((e) => e.date.startsWith(prefix));
  return calculateProgress(monthEntries);
}

export function isWeekFullyCompleted(entries: WorkoutEntry[], anchorDate: Date): boolean {
  const stats = getWeekProgress(entries, anchorDate);
  return stats.total > 0 && stats.completed === stats.total;
}

export function countCompletedDaysInStreak(entries: WorkoutEntry[], todayKey: string = formatDateKey(new Date())): number {
  const completedWorkoutDates = new Set(
    entries.filter((e) => !e.isRestDay && e.completed).map((e) => e.date),
  );
  const restDates = new Set(entries.filter((e) => Boolean(e.isRestDay)).map((e) => e.date));

  let streak = 0;
  let cursor = parseDateKey(todayKey);

  // If today hasn't been completed yet (including scheduled rest days), check from yesterday so active streaks stay visible.
  if (!completedWorkoutDates.has(todayKey)) {
    cursor = addDays(cursor, -1);
  }

  for (let i = 0; i < 365; i++) {
    const key = formatDateKey(cursor);
    if (completedWorkoutDates.has(key)) {
      streak += 1;
      cursor = addDays(cursor, -1);
    } else if (restDates.has(key) && streak > 0) {
      cursor = addDays(cursor, -1);
    } else {
      break;
    }
  }
  return streak;
}

export function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export function sanitizeText(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLength);
}

export function applyRoutineToWeek(
  existingEntries: WorkoutEntry[],
  anchorDate: Date,
  mode: 'merge' | 'replace' = 'merge',
): WorkoutEntry[] {
  const weekCells = buildWeekGrid(anchorDate);
  const weekKeys = new Set(weekCells.map((c) => c.dateKey));
  const nowIso = new Date().toISOString();

  const retained =
    mode === 'replace'
      ? existingEntries.filter((e) => !weekKeys.has(e.date))
      : [...existingEntries];

  const occupiedDates = new Set(retained.filter((e) => weekKeys.has(e.date)).map((e) => e.date));

  const added: WorkoutEntry[] = [];
  for (const cell of weekCells) {
    if (mode === 'merge' && occupiedDates.has(cell.dateKey)) {
      continue;
    }
    const tpl = WEEKLY_ROUTINE_TEMPLATE[cell.weekdayIndex];
    if (!tpl) continue;

    added.push({
      id: createId('wo'),
      date: cell.dateKey,
      title: tpl.title,
      exercises: tpl.exercises.map((ex, idx) => ({
        id: createId(`ex${idx}`),
        name: ex.name,
        setsReps: ex.setsReps,
      })),
      notes: tpl.notes,
      completed: false,
      isRestDay: tpl.isRestDay,
      createdAt: nowIso,
      updatedAt: nowIso,
    });
  }

  return [...retained, ...added];
}

export function applyCustomRoutineToWeek(
  existingEntries: WorkoutEntry[],
  days: Array<{
    weekdayIndex: number;
    title: string;
    isRestDay: boolean;
    exercises: Array<{ name: string; setsReps: string }>;
    notes: string;
  }>,
  anchorDate: Date,
  mode: 'merge' | 'replace' = 'merge',
): WorkoutEntry[] {
  const weekCells = buildWeekGrid(anchorDate);
  const weekKeys = new Set(weekCells.map((c) => c.dateKey));
  const nowIso = new Date().toISOString();

  const retained =
    mode === 'replace'
      ? existingEntries.filter((e) => !weekKeys.has(e.date))
      : [...existingEntries];

  const occupiedDates = new Set(retained.filter((e) => weekKeys.has(e.date)).map((e) => e.date));
  const dayByIdx = new Map(days.map((d) => [d.weekdayIndex, d]));

  const added: WorkoutEntry[] = [];
  for (const cell of weekCells) {
    if (mode === 'merge' && occupiedDates.has(cell.dateKey)) {
      continue;
    }
    const tpl = dayByIdx.get(cell.weekdayIndex);
    if (!tpl) continue;

    added.push({
      id: createId('wo'),
      date: cell.dateKey,
      title: sanitizeText(tpl.title, MAX_TITLE_LENGTH) || 'Workout',
      exercises: tpl.exercises.slice(0, MAX_EXERCISES_PER_ENTRY).map((ex, idx) => ({
        id: createId(`ex${idx}`),
        name: sanitizeText(ex.name, MAX_TITLE_LENGTH),
        setsReps: sanitizeText(ex.setsReps, 64),
      })).filter((ex) => ex.name.length > 0),
      notes: sanitizeText(tpl.notes, MAX_TEXT_LENGTH),
      completed: false,
      isRestDay: Boolean(tpl.isRestDay),
      createdAt: nowIso,
      updatedAt: nowIso,
    });
  }

  return [...retained, ...added];
}

export function createInitialState(): BuildModeState {
  return {
    version: 3,
    entries: [],
    habitsByDate: {},
    celebratedWeeks: [],
    seededInitialWeek: false,
    profile: null,
    customRoutines: [],
    welcomeDismissed: false,
  };
}

function isValidDateKey(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

const VALID_LEVELS = new Set(['beginner', 'intermediate', 'advanced', 'pro']);

function sanitizeExercise(raw: unknown): Exercise | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const name = sanitizeText(obj.name, MAX_TITLE_LENGTH);
  if (!name) return null;
  const level =
    typeof obj.level === 'string' && VALID_LEVELS.has(obj.level)
      ? (obj.level as Exercise['level'])
      : undefined;
  return {
    id: sanitizeText(obj.id, 64) || createId('ex'),
    name,
    setsReps: sanitizeText(obj.setsReps, 64),
    ...(level ? { level } : {}),
  };
}

function sanitizeEntry(raw: unknown): WorkoutEntry | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (!isValidDateKey(obj.date)) return null;
  const title = sanitizeText(obj.title, MAX_TITLE_LENGTH);
  if (!title) return null;

  const rawExercises = Array.isArray(obj.exercises) ? obj.exercises : [];
  const exercises: Exercise[] = [];
  for (const item of rawExercises.slice(0, MAX_EXERCISES_PER_ENTRY)) {
    const clean = sanitizeExercise(item);
    if (clean) exercises.push(clean);
  }

  const nowIso = new Date().toISOString();
  return {
    id: sanitizeText(obj.id, 64) || createId('wo'),
    date: obj.date,
    title,
    exercises,
    notes: sanitizeText(obj.notes, MAX_TEXT_LENGTH),
    completed: Boolean(obj.completed),
    isRestDay: Boolean(obj.isRestDay),
    createdAt: typeof obj.createdAt === 'string' ? obj.createdAt.slice(0, 40) : nowIso,
    updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt.slice(0, 40) : nowIso,
  };
}

export function sanitizeState(raw: unknown): BuildModeState | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const rawEntries = Array.isArray(obj.entries) ? obj.entries : [];
  const entries: WorkoutEntry[] = [];
  for (const item of rawEntries.slice(0, MAX_ENTRIES)) {
    const clean = sanitizeEntry(item);
    if (clean) entries.push(clean);
  }

  const habitsByDate: Record<string, string[]> = {};
  if (obj.habitsByDate && typeof obj.habitsByDate === 'object') {
    for (const [key, value] of Object.entries(obj.habitsByDate as Record<string, unknown>)) {
      if (isValidDateKey(key) && Array.isArray(value)) {
        habitsByDate[key] = value
          .filter((id): id is string => typeof id === 'string')
          .map((id) => id.slice(0, 32))
          .slice(0, 20);
      }
    }
  }

  const celebratedWeeks = Array.isArray(obj.celebratedWeeks)
    ? obj.celebratedWeeks.filter(isValidDateKey).slice(0, 200)
    : [];

  const validGoals = new Set(['build_muscle', 'lose_fat', 'stay_fit', 'strength', 'custom']);
  let profile: BuildModeState['profile'] = null;
  if (obj.profile && typeof obj.profile === 'object') {
    const p = obj.profile as Record<string, unknown>;
    const name = sanitizeText(p.name, 80);
    if (name) {
      const ageNum = typeof p.age === 'number' && p.age >= 10 && p.age <= 110 ? Math.round(p.age) : undefined;
      const legacyGoal: NonNullable<BuildModeState['profile']>['goal'] =
        typeof p.goal === 'string' && validGoals.has(p.goal)
          ? (p.goal as NonNullable<BuildModeState['profile']>['goal'])
          : 'stay_fit';
      const parsedGoals = Array.isArray(p.goals)
        ? Array.from(
            new Set(
              p.goals.filter(
                (g): g is NonNullable<BuildModeState['profile']>['goal'] =>
                  typeof g === 'string' && validGoals.has(g),
              ),
            ),
          ).slice(0, 5)
        : [legacyGoal];
      const safeGoals = parsedGoals.length > 0 ? parsedGoals : [legacyGoal];
      profile = {
        name,
        age: ageNum,
        bodyWeight: sanitizeText(p.bodyWeight, 32) || undefined,
        bodyHeight: sanitizeText(p.bodyHeight, 32) || undefined,
        bodyType: sanitizeText(p.bodyType, 40) || undefined,
        ...(isSafeAvatarDataUrl(p.avatarDataUrl) ? { avatarDataUrl: p.avatarDataUrl } : {}),
        goal: safeGoals[0],
        goals: safeGoals,
        goalNote: sanitizeText(p.goalNote, 300) || undefined,
        fitnessLevel: typeof p.fitnessLevel === 'string' && VALID_LEVELS.has(p.fitnessLevel)
          ? (p.fitnessLevel as NonNullable<BuildModeState['profile']>['fitnessLevel'])
          : 'beginner',
        daysPerWeek: typeof p.daysPerWeek === 'number'
          ? Math.max(1, Math.min(7, Math.round(p.daysPerWeek)))
          : 5,
        onboardingCompleted: Boolean(p.onboardingCompleted),
        defaultTimerSeconds: typeof p.defaultTimerSeconds === 'number'
          ? Math.max(5, Math.min(3600, Math.round(p.defaultTimerSeconds)))
          : 60,
      };
    }
  }

  const customRoutines: BuildModeState['customRoutines'] = [];
  if (Array.isArray(obj.customRoutines)) {
    for (const rawRt of obj.customRoutines.slice(0, 20)) {
      if (!rawRt || typeof rawRt !== 'object') continue;
      const r = rawRt as Record<string, unknown>;
      const rName = sanitizeText(r.name, MAX_TITLE_LENGTH);
      if (!rName || !Array.isArray(r.days)) continue;
      const nowIso = new Date().toISOString();
      const days = r.days.slice(0, 7).map((d) => {
        const dayObj = (d && typeof d === 'object' ? d : {}) as Record<string, unknown>;
        const idx = typeof dayObj.weekdayIndex === 'number'
          ? Math.max(0, Math.min(6, Math.floor(dayObj.weekdayIndex)))
          : 0;
        const exList = Array.isArray(dayObj.exercises)
          ? dayObj.exercises.slice(0, MAX_EXERCISES_PER_ENTRY).map((ex) => {
              const exObj = (ex && typeof ex === 'object' ? ex : {}) as Record<string, unknown>;
              return {
                name: sanitizeText(exObj.name, MAX_TITLE_LENGTH),
                setsReps: sanitizeText(exObj.setsReps, 64),
              };
            }).filter((ex) => ex.name.length > 0)
          : [];
        return {
          weekdayIndex: idx,
          dayName: sanitizeText(dayObj.dayName, 20) || 'Day',
          title: sanitizeText(dayObj.title, MAX_TITLE_LENGTH) || 'Workout',
          isRestDay: Boolean(dayObj.isRestDay),
          exercises: exList,
          notes: sanitizeText(dayObj.notes, MAX_TEXT_LENGTH),
        };
      });
      if (days.length > 0) {
        customRoutines.push({
          id: sanitizeText(r.id, 64) || createId('rt'),
          name: rName,
          sourceFile: sanitizeText(r.sourceFile, 120),
          days,
          createdAt: typeof r.createdAt === 'string' ? r.createdAt.slice(0, 40) : nowIso,
          updatedAt: typeof r.updatedAt === 'string' ? r.updatedAt.slice(0, 40) : nowIso,
        });
      }
    }
  }

  let customHabits: BuildModeState['customHabits'];
  if (Array.isArray(obj.customHabits)) {
    const cleaned = obj.customHabits
      .slice(0, 12)
      .map((item) => {
        if (!item || typeof item !== 'object') return null;
        const h = item as Record<string, unknown>;
        const label = sanitizeText(h.label, 60);
        if (!label) return null;
        return {
          id: sanitizeText(h.id, 32) || createId('hb'),
          label,
          detail: sanitizeText(h.detail, 140),
        };
      })
      .filter((h): h is NonNullable<typeof h> => h !== null);
    if (cleaned.length > 0) {
      customHabits = cleaned;
    }
  }

  const validCategories = new Set<RoutineCategory>(['morning', 'workout', 'work', 'recovery', 'evening']);
  let dailyTasks: DailyRoutineTask[] | undefined;
  if (Array.isArray(obj.dailyTasks)) {
    const cleanedTasks: DailyRoutineTask[] = [];
    for (const item of obj.dailyTasks.slice(0, 60)) {
      if (!item || typeof item !== 'object') continue;
      const t = item as Record<string, unknown>;
      const title = sanitizeText(t.title, 100);
      if (!title) continue;
      const timeRaw = typeof t.time === 'string' && /^\d{2}:\d{2}$/.test(t.time) ? t.time : '08:00';
      const category: RoutineCategory =
        typeof t.category === 'string' && validCategories.has(t.category as RoutineCategory)
          ? (t.category as RoutineCategory)
          : 'morning';
      const dur =
        typeof t.durationMin === 'number' && Number.isFinite(t.durationMin)
          ? Math.max(5, Math.min(600, Math.round(t.durationMin)))
          : undefined;
      cleanedTasks.push({
        id: sanitizeText(t.id, 64) || createId('tk'),
        time: timeRaw,
        title,
        category,
        ...(dur ? { durationMin: dur } : {}),
        notes: sanitizeText(t.notes, 200),
        completed: Boolean(t.completed),
      });
    }
    dailyTasks = sortRoutineTasks(cleanedTasks);
  }

  const validTimerModes = new Set<TimerMode>(['rest', 'short_break', 'long_break']);
  let timerHistory: TimerSessionLog[] | undefined;
  if (Array.isArray(obj.timerHistory)) {
    const cleanedHistory: TimerSessionLog[] = [];
    for (const item of obj.timerHistory.slice(0, 40)) {
      if (!item || typeof item !== 'object') continue;
      const s = item as Record<string, unknown>;
      const mode: TimerMode =
        typeof s.mode === 'string' && validTimerModes.has(s.mode as TimerMode)
          ? (s.mode as TimerMode)
          : 'rest';
      const durationSeconds =
        typeof s.durationSeconds === 'number' && Number.isFinite(s.durationSeconds)
          ? Math.max(5, Math.min(3600, Math.round(s.durationSeconds)))
          : 60;
      const completedAt =
        typeof s.completedAt === 'string' ? s.completedAt.slice(0, 40) : new Date().toISOString();
      cleanedHistory.push({
        id: sanitizeText(s.id, 64) || createId('tm'),
        mode,
        durationSeconds,
        completedAt,
      });
    }
    timerHistory = cleanedHistory;
  }

  const validRankIds = new Set<RankTierId>([
    'rookie',
    'bronze',
    'silver',
    'gold',
    'platinum',
    'diamond',
    'elite',
    'master',
    'grandmaster',
    'champion',
  ]);

  const completedChallengesByWeek: Record<string, string[]> = {};
  if (obj.completedChallengesByWeek && typeof obj.completedChallengesByWeek === 'object') {
    for (const [wk, val] of Object.entries(obj.completedChallengesByWeek as Record<string, unknown>)) {
      if (isValidDateKey(wk) && Array.isArray(val)) {
        completedChallengesByWeek[wk] = Array.from(
          new Set(val.filter((id): id is string => typeof id === 'string').map((id) => id.slice(0, 40))),
        );
      }
    }
  }

  const validDiffs = new Set<ChallengeDifficulty>(['easy', 'standard', 'pro']);
  const challengePlansByWeek: Record<string, WeeklyChallengePlan> = {};
  if (obj.challengePlansByWeek && typeof obj.challengePlansByWeek === 'object') {
    for (const [week, raw] of Object.entries(obj.challengePlansByWeek as Record<string, unknown>)) {
      if (!isValidDateKey(week) || !raw || typeof raw !== 'object') continue;
      const plan = raw as Record<string, unknown>;
      if (validDiffs.has(plan.difficulty as ChallengeDifficulty) && Number.isInteger(plan.rotation) &&
          Number(plan.rotation) >= 0 && Number(plan.rotation) < 3) {
        challengePlansByWeek[week] = { difficulty: plan.difficulty as ChallengeDifficulty, rotation: Number(plan.rotation) };
      }
    }
  }
  const challengeDifficulty: ChallengeDifficulty | undefined =
    typeof obj.challengeDifficulty === 'string' && validDiffs.has(obj.challengeDifficulty as ChallengeDifficulty)
      ? (obj.challengeDifficulty as ChallengeDifficulty)
      : undefined;

  const unlockedRanks: RankTierId[] = Array.isArray(obj.unlockedRanks)
    ? Array.from(
        new Set(
          obj.unlockedRanks.filter((r): r is RankTierId => typeof r === 'string' && validRankIds.has(r as RankTierId)),
        ),
      )
    : [];

  const achievementHistory: RankAchievementRecord[] = [];
  if (Array.isArray(obj.achievementHistory)) {
    for (const rawAch of obj.achievementHistory.slice(0, 20)) {
      if (!rawAch || typeof rawAch !== 'object') continue;
      const a = rawAch as Record<string, unknown>;
      if (typeof a.rankId === 'string' && validRankIds.has(a.rankId as RankTierId)) {
        achievementHistory.push({
          rankId: a.rankId as RankTierId,
          label: sanitizeText(a.label, 32) || a.rankId,
          achievedAt: typeof a.achievedAt === 'string' ? a.achievedAt.slice(0, 40) : new Date().toISOString(),
          bonusPoints: typeof a.bonusPoints === 'number' && Number.isFinite(a.bonusPoints) ? Math.max(0, Math.round(a.bonusPoints)) : 10,
        });
      }
    }
  }

  let notifications: NotificationSettings | undefined;
  if (obj.notifications && typeof obj.notifications === 'object') {
    const n = obj.notifications as Record<string, unknown>;
    const cleanTime = (v: unknown, fallback: string) =>
      typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? v : fallback;
    notifications = {
      enabled: Boolean(n.enabled),
      soundEnabled: n.soundEnabled !== false,
      workoutReminderEnabled: n.workoutReminderEnabled !== false,
      workoutReminderTime: cleanTime(n.workoutReminderTime, '18:00'),
      habitReminderEnabled: n.habitReminderEnabled !== false,
      habitReminderTime: cleanTime(n.habitReminderTime, '20:00'),
      timerAlertEnabled: n.timerAlertEnabled !== false,
    };
  }

  return {
    version: 5,
    entries,
    habitsByDate,
    ...(customHabits ? { customHabits } : {}),
    ...(dailyTasks ? { dailyTasks } : {}),
    ...(timerHistory ? { timerHistory } : {}),
    completedChallengesByWeek,
    challengePlansByWeek,
    ...(typeof obj.challengeOwnerUid === 'string' ? { challengeOwnerUid: obj.challengeOwnerUid.slice(0, 128) } : {}),
    ...(obj.dailyWorkoutTask && typeof obj.dailyWorkoutTask === 'object' &&
      Number.isSafeInteger((obj.dailyWorkoutTask as Record<string, unknown>).cycle)
      ? { dailyWorkoutTask: {
          cycle: Math.max(0, Number((obj.dailyWorkoutTask as Record<string, unknown>).cycle)),
          completedAt: typeof (obj.dailyWorkoutTask as Record<string, unknown>).completedAt === 'string' &&
            Number.isFinite(Date.parse((obj.dailyWorkoutTask as Record<string, unknown>).completedAt as string))
            ? (obj.dailyWorkoutTask as Record<string, unknown>).completedAt as string : null,
        } } : {}),
    ...(challengeDifficulty ? { challengeDifficulty } : {}),
    unlockedRanks,
    achievementHistory,
    ...(notifications ? { notifications } : {}),
    celebratedWeeks,
    seededInitialWeek: Boolean(obj.seededInitialWeek),
    profile,
    customRoutines,
    welcomeDismissed: Boolean(obj.welcomeDismissed),
  };
}

export function sortRoutineTasks(tasks: DailyRoutineTask[]): DailyRoutineTask[] {
  return [...tasks].sort((a, b) => {
    const cmp = a.time.localeCompare(b.time);
    return cmp !== 0 ? cmp : a.title.localeCompare(b.title);
  });
}

export function loadState(): BuildModeState {
  if (typeof window === 'undefined') {
    return createInitialState();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = createInitialState();
      saveState(initial);
      return initial;
    }
    const parsed = JSON.parse(raw);
    const clean = sanitizeState(parsed);
    if (!clean) {
      const initial = createInitialState();
      saveState(initial);
      return initial;
    }
    return clean;
  } catch {
    return createInitialState();
  }
}

export function saveState(state: BuildModeState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or private browsing errors gracefully.
  }
}

export function formatTimerSeconds(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${pad2(secs)}`;
}
