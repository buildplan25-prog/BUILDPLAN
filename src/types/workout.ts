export interface Exercise {
  id: string;
  name: string;
  setsReps: string;
  level?: FitnessLevel;
}

export interface WorkoutEntry {
  id: string;
  date: string; // YYYY-MM-DD in local time
  title: string;
  exercises: Exercise[];
  notes: string;
  completed: boolean;
  isRestDay?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface RoutineDayTemplate {
  weekdayIndex: number; // 0 = Monday ... 6 = Sunday
  dayName: string;
  title: string;
  isRestDay: boolean;
  exercises: Array<{ name: string; setsReps: string }>;
  notes: string;
}

export interface CustomRoutine {
  id: string;
  name: string;
  sourceFile: string;
  days: RoutineDayTemplate[];
  createdAt: string;
  updatedAt: string;
}

export interface HabitTip {
  id: string;
  label: string;
  detail: string;
}

export type RoutineCategory = 'morning' | 'workout' | 'work' | 'recovery' | 'evening';

export interface DailyRoutineTask {
  id: string;
  time: string; // HH:MM (24h)
  title: string;
  category: RoutineCategory;
  durationMin?: number;
  notes: string;
  completed: boolean;
}

export type TimerMode = 'rest' | 'short_break' | 'long_break';

export interface TimerSessionLog {
  id: string;
  mode: TimerMode;
  durationSeconds: number;
  completedAt: string;
}

export type AppRoute = '/calendar' | '/timer' | '/habits' | '/routine' | '/leaderboard';

export type FitnessGoal = 'build_muscle' | 'lose_fat' | 'stay_fit' | 'strength' | 'custom';
export type FitnessLevel = 'beginner' | 'intermediate' | 'advanced' | 'pro';
export type RankTierId =
  | 'rookie'
  | 'bronze'
  | 'silver'
  | 'gold'
  | 'platinum'
  | 'diamond'
  | 'elite'
  | 'master'
  | 'grandmaster'
  | 'champion';

export interface RankTierInfo {
  id: RankTierId;
  label: string;
  shortLabel?: string;
  minPoints: number;
  maxPoints: number | null;
}

export type ChallengeDifficulty = 'easy' | 'standard' | 'pro';

export interface WeeklyChallengeTask {
  id: string;
  title: string;
  description: string;
  target: number;
  current: number;
  points: number;
  completed: boolean;
  autoTracked: boolean;
}

export interface RankAchievementRecord {
  rankId: RankTierId;
  label: string;
  achievedAt: string; // ISO string
  bonusPoints: number;
}

export interface NotificationSettings {
  enabled: boolean;
  soundEnabled: boolean;
  workoutReminderEnabled: boolean;
  workoutReminderTime: string; // HH:MM
  habitReminderEnabled: boolean;
  habitReminderTime: string; // HH:MM
  timerAlertEnabled: boolean;
}

export interface WeeklyPointsSummary {
  totalPoints: number;
  weekPoints: number;
  completedDayPoints: number;
  challengePoints: number;
  habitPoints: number;
  rankBonusPoints: number;
  completedWorkoutDaysCount: number;
  weekCompletedDaysCount: number;
  weekCompletedChallengesCount: number;
  rank: RankTierInfo;
  nextRank: RankTierInfo | null;
  pointsToNext: number;
  progressPercent: number;
  unlockedRankIds: RankTierId[];
  challenges: WeeklyChallengeTask[];
}

export interface UserProfile {
  name: string;
  age?: number;
  bodyWeight?: string;
  bodyHeight?: string;
  bodyType?: string;
  avatarDataUrl?: string;
  goal: FitnessGoal;
  goals?: FitnessGoal[];
  goalNote?: string;
  fitnessLevel: FitnessLevel;
  daysPerWeek: number;
  onboardingCompleted: boolean;
  defaultTimerSeconds: number;
}

export type ViewMode = 'month' | 'week' | 'day';

export type DayStatus = 'empty' | 'rest' | 'planned' | 'completed' | 'rest-completed';

export interface CalendarCell {
  dateKey: string;
  year: number;
  month: number; // 0-indexed
  day: number;
  weekdayIndex: number; // 0 = Mon ... 6 = Sun
  isCurrentMonth: boolean;
  isToday: boolean;
}

export interface ProgressStats {
  total: number;
  completed: number;
  restTotal: number;
  restCompleted: number;
  percentage: number;
}

export interface WeeklyChallengePlan {
  difficulty: ChallengeDifficulty;
  rotation: number;
}
export interface BuildModeState {
  version: number;
  entries: WorkoutEntry[];
  habitsByDate: Record<string, string[]>;
  customHabits?: HabitTip[];
  dailyTasks?: DailyRoutineTask[];
  timerHistory?: TimerSessionLog[];
  completedChallengesByWeek?: Record<string, string[]>;
  challengePlansByWeek?: Record<string, WeeklyChallengePlan>;
  challengeOwnerUid?: string;
  dailyWorkoutTask?: { cycle: number; completedAt: string | null };
  challengeDifficulty?: ChallengeDifficulty;
  unlockedRanks?: RankTierId[];
  achievementHistory?: RankAchievementRecord[];
  notifications?: NotificationSettings;
  celebratedWeeks: string[];
  seededInitialWeek: boolean;
  profile: UserProfile | null;
  customRoutines: CustomRoutine[];
  welcomeDismissed: boolean;
}

export type LeaderboardFilter = 'global' | 'weekly' | 'monthly' | 'all_time';

export interface LeaderboardEntry {
  userId: string;
  displayName: string;
  avatarDataUrl: string;
  rankId: RankTierId;
  rankLabel: string;
  totalPoints: number;
  weeklyPoints: number;
  monthlyPoints: number;
  completedWorkouts: number;
  habitCompletions: number;
  currentStreak: number;
  weekKey: string;
  monthKey: string;
  updatedAt: string;
}
