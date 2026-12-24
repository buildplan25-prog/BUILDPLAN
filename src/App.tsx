import { AvatarImage } from './components/AvatarImage';
import { useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { Upload, User as UserIcon, MailCheck } from 'lucide-react';
import { Header } from './components/Header';
import { ProgressSummary } from './components/ProgressSummary';
import { RankCard } from './components/RankCard';
import { getDailyWorkoutTask, weeklyRotation } from './utils/workoutSchedule.js';
import { loadChallengeWeeks, saveChallengeWeek, loadChallengeProfile, saveChallengeProfile } from './firebase/challengeService';
import { CalendarGrid } from './components/CalendarGrid';
import { DayPanel } from './components/DayPanel';
import { ConfettiCanvas } from './components/ConfettiCanvas';
import { OfflineBanner } from './components/OfflineBanner';
import { WelcomeScreen } from './components/WelcomeScreen';
import { ProfileOnboardingModal } from './components/ProfileOnboardingModal';
import { PlanUploadModal } from './components/PlanUploadModal';
import { RankUpModal } from './components/RankUpModal';
import { NotificationsModal } from './components/NotificationsModal';
import { NotificationLaunchPrompt } from './components/NotificationLaunchPrompt';
import { useColorTheme } from './hooks/useColorTheme';
import { AboutModal } from './components/AboutModal';
import { TimerPage } from './pages/TimerPage';
import { HabitsPage } from './pages/HabitsPage';
import { RoutinePage } from './pages/RoutinePage';
import { LeaderboardPage } from './pages/LeaderboardPage';
import { DAILY_HABITS } from './data/routineTemplate';
import { parseAppRoute, toAppHref } from './utils/paths';
import { auth } from './firebase/config';
import {
  batchUpsertWorkouts,
  deleteCustomRoutine,
  deleteWorkout,
  loadCustomRoutines,
  loadUserHabits,
  loadUserProfile,
  loadUserWorkouts,
  resendVerificationEmail,
  saveCustomRoutine,
  saveHabitLog,
  saveUserProfile,
  signOutUser,
  upsertLeaderboardEntry,
  upsertWorkout,
} from './firebase/dataService';
import type {
  AppRoute,
  BuildModeState,
  ChallengeDifficulty,
  CustomRoutine,
  DailyRoutineTask,
  FitnessGoal,
  HabitTip,
  NotificationSettings,
  RankTierInfo,
  TimerMode,
  TimerSessionLog,
  UserProfile,
  ViewMode,
  WorkoutEntry,
} from './types/workout';
import {
  addDays,
  addMonths,
  applyCustomRoutineToWeek,
  buildMonthGrid,
  buildWeekGrid,
  countCompletedDaysInStreak,
  createId,
  formatDateKey,
  formatDhakaDateKey,
  millisecondsUntilDhakaMidnight,
  formatMonthHeading,
  formatWeekRangeHeading,
  getEntriesForDate,
  getMonthProgress,
  getWeekId,
  getWeekProgress,
  isWeekFullyCompleted,
  loadState,
  pad2,
  parseDateKey,
  saveState,
} from './utils/calendar';
import type { ParsedPlanResult } from './utils/planParser';
import {
  calculateGamificationSummary,
  computeLeaderboardMetrics,
  getRankForPoints,
  RANK_UP_BONUS_POINTS,
  resolveUnlockedRanks,
} from './utils/points';
import {
  DEFAULT_NOTIFICATION_SETTINGS,
  sendBuildplanNotification,
  shouldFireReminder,
} from './utils/notifications';
import { installAudioUnlocker, playRankCelebrationSound } from './utils/sound';

const GOAL_LABELS: Record<FitnessGoal, string> = {
  build_muscle: 'Build muscle',
  lose_fat: 'Lose fat',
  stay_fit: 'Stay fit',
  strength: 'Gain strength',
  custom: 'Custom plan',
};

const ROUTE_TITLES: Record<AppRoute, string> = {
  '/calendar': 'Calendar — BUILDPLAN',
  '/timer': 'Rest Timer — BUILDPLAN',
  '/habits': 'Daily Habits — BUILDPLAN',
  '/routine': 'Routine — BUILDPLAN',
  '/leaderboard': 'Leaderboard — BUILDPLAN',
};

export default function App() {
  const { theme, setTheme } = useColorTheme();
  const [store, setStore] = useState<BuildModeState>(() => loadState());
  const [activeRoute, setActiveRoute] = useState<AppRoute>(() =>
    typeof window !== 'undefined' ? parseAppRoute(window.location.pathname) : '/calendar',
  );
  const [anchorDate, setAnchorDate] = useState<Date>(() => new Date());
  const [viewMode, setViewMode] = useState<ViewMode>('month');
  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(null);
  const [pulsingDateKey, setPulsingDateKey] = useState<string | null>(null);
  const [transitionDir, setTransitionDir] = useState<'next' | 'prev' | 'fade'>('fade');
  const [transitionNonce, setTransitionNonce] = useState(0);
  const [confettiTrigger, setConfettiTrigger] = useState(0);
  const [timerTrigger, setTimerTrigger] = useState<{ seconds: number; nonce: number } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [showWelcome, setShowWelcome] = useState(true);
  const [welcomeMode, setWelcomeMode] = useState<'welcome' | 'signin' | 'signup'>('welcome');
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [isFirstTimeOnboarding, setIsFirstTimeOnboarding] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showNotificationsModal, setShowNotificationsModal] = useState(false);
  const [showAboutModal, setShowAboutModal] = useState(false);
  const [rankUpCelebration, setRankUpCelebration] = useState<{
    rank: RankTierInfo;
    nextRank: RankTierInfo | null;
    totalPoints: number;
  } | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator === 'undefined' ? true : navigator.onLine,
  );
  const [leaderboardSyncVersion, setLeaderboardSyncVersion] = useState(0);
  const [challengeCloudUid, setChallengeCloudUid] = useState<string | null>(null);
  const [challengeSyncRetry, setChallengeSyncRetry] = useState(0);
  const savedChallengeWeeksRef = useRef<Record<string, string>>({});
  const savedChallengeProfileRef = useRef('');

  const pulseTimeoutRef = useRef<number | null>(null);
  const noticeTimeoutRef = useRef<number | null>(null);
  const syncedUidRef = useRef<string | null>(null);
  const lastLeaderboardKeyRef = useRef<string | null>(null);
  const firedRemindersRef = useRef<{ workout?: string; habit?: string }>({});

  const [todayKey, setTodayKey] = useState(() => formatDhakaDateKey());

  const [habitsDateKey, setHabitsDateKey] = useState<string>(() => formatDhakaDateKey());
  const canCloudSync = Boolean(authReady && user && user.emailVerified);
  const currentWeekId = getWeekId(parseDateKey(todayKey));
  const dailyWorkoutTask = useMemo(
    () => getDailyWorkoutTask(todayKey, store.completedChallengesByWeek?.[currentWeekId] ?? [], store.dailyWorkoutTask),
    [todayKey, currentWeekId, store.completedChallengesByWeek, store.dailyWorkoutTask],
  );

  // Refresh the local day at midnight and when a suspended app resumes.
  useEffect(() => {
    let timeout: number;
    const checkDay = () => {
      const now = new Date();
      const nextKey = formatDhakaDateKey(now);
      if (nextKey !== todayKey) {
        setTodayKey(nextKey);
        setHabitsDateKey(nextKey);
        setAnchorDate((date) => formatDhakaDateKey(date) === todayKey ? parseDateKey(nextKey) : date);
      }
    };
    timeout = window.setTimeout(checkDay, millisecondsUntilDhakaMidnight() + 50);
    window.addEventListener('focus', checkDay);
    window.addEventListener('pageshow', checkDay);
    document.addEventListener('visibilitychange', checkDay);
    checkDay();
    return () => {
      window.clearTimeout(timeout);
      window.removeEventListener('focus', checkDay);
      window.removeEventListener('pageshow', checkDay);
      document.removeEventListener('visibilitychange', checkDay);
    };
  }, [todayKey]);

  // Sync URL on mount and browser back/forward navigation
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onPopState = () => {
      setActiveRoute(parseAppRoute(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.title = ROUTE_TITLES[activeRoute];
    }
  }, [activeRoute]);

  const navigateTo = (route: AppRoute) => {
    if (route === activeRoute) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    window.history.pushState({}, '', toAppHref(route));
    setActiveRoute(route);
    setSelectedDateKey(null);
    window.scrollTo(0, 0);
  };

  useEffect(() => {
    saveState(store);
  }, [store]);

  useEffect(() => {
    const cleanupAudio = installAudioUnlocker();
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      cleanupAudio();
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      if (pulseTimeoutRef.current !== null) window.clearTimeout(pulseTimeoutRef.current);
      if (noticeTimeoutRef.current !== null) window.clearTimeout(noticeTimeoutRef.current);
    };
  }, []);

  // Auth readiness gate
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
      if (currentUser) {
        setShowWelcome(false);
        setActiveRoute('/calendar');
        window.history.replaceState({}, '', toAppHref('/calendar'));
      } else {
        syncedUidRef.current = null;
        lastLeaderboardKeyRef.current = null;
      }
    });
    return unsubscribe;
  }, []);

  // Read account history before uploading challenge records.
  useEffect(() => {
    setChallengeCloudUid(null);
    savedChallengeWeeksRef.current = {};
    savedChallengeProfileRef.current = '';
    if (!authReady || !user?.emailVerified) return;
    let cancelled = false;
    let timer = 0;
    const uid = user.uid;
    const load = async () => {
      try {
        const [weeks, profile] = await Promise.all([loadChallengeWeeks(uid), loadChallengeProfile(uid)]);
        if (cancelled) return;
        setStore((prev) => {
          const sameOwner = !prev.challengeOwnerUid || prev.challengeOwnerUid === uid;
          const records = sameOwner ? { ...(prev.completedChallengesByWeek ?? {}) } : {};
          for (const [week, ids] of Object.entries(weeks.records)) {
            records[week] = [...new Set([...(records[week] ?? []), ...ids])];
          }
          const ranks = [...new Set([...(sameOwner ? prev.unlockedRanks ?? [] : []), ...profile.unlockedRanks])];
          const history = new Map((sameOwner ? prev.achievementHistory ?? [] : []).map((item) => [item.rankId, item]));
          for (const item of profile.achievementHistory) if (!history.has(item.rankId)) history.set(item.rankId, item);
          return { ...prev, challengeOwnerUid: uid, completedChallengesByWeek: records,
            challengePlansByWeek: { ...(sameOwner ? prev.challengePlansByWeek : {}), ...weeks.plans },
            challengeDifficulty: profile.difficulty ?? prev.challengeDifficulty,
            unlockedRanks: ranks, achievementHistory: [...history.values()],
            dailyWorkoutTask: sameOwner ? prev.dailyWorkoutTask : undefined };
        });
        setChallengeCloudUid(uid);
      } catch {
        if (!cancelled) timer = window.setTimeout(() => void load(), 60000);
      }
    };
    void load();
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [authReady, user]);

  useEffect(() => {
    if (!challengeCloudUid || user?.uid !== challengeCloudUid || store.challengeOwnerUid !== challengeCloudUid) return;
    let cancelled = false;
    let timer = 0;
    const uid = challengeCloudUid;
    const sync = async () => {
      let failed = false;
      for (const [week, ids] of Object.entries(store.completedChallengesByWeek ?? {})) {
        const plan = store.challengePlansByWeek?.[week] ?? { difficulty: challengeDifficulty, rotation: 0 };
        const signature = JSON.stringify([ids, plan]);
        if (savedChallengeWeeksRef.current[week] === signature) continue;
        try {
          const result = await saveChallengeWeek(uid, week, ids, plan);
          if (cancelled) return;
          savedChallengeWeeksRef.current[week] = JSON.stringify([result.completedIds, result.plan]);
          setStore((prev) => {
            if (prev.challengeOwnerUid !== uid) return prev;
            const current = prev.completedChallengesByWeek?.[week] ?? [];
            const merged = [...new Set([...current, ...result.completedIds])];
            const oldPlan = prev.challengePlansByWeek?.[week];
            if (merged.length === current.length && oldPlan?.difficulty === result.plan.difficulty && oldPlan.rotation === result.plan.rotation) return prev;
            return { ...prev, completedChallengesByWeek: { ...prev.completedChallengesByWeek, [week]: merged },
              challengePlansByWeek: { ...prev.challengePlansByWeek, [week]: result.plan } };
          });
        } catch { failed = true; }
      }
      const ranks = store.unlockedRanks ?? [];
      const history = store.achievementHistory ?? [];
      const signature = JSON.stringify([ranks, history, challengeDifficulty]);
      if (savedChallengeProfileRef.current !== signature) {
        try {
          const result = await saveChallengeProfile(uid, ranks, history, challengeDifficulty);
          if (cancelled) return;
          savedChallengeProfileRef.current = JSON.stringify([result.unlockedRanks, result.achievementHistory, challengeDifficulty]);
          setStore((prev) => {
            if (prev.challengeOwnerUid !== uid) return prev;
            const nextRanks = [...new Set([...(prev.unlockedRanks ?? []), ...result.unlockedRanks])];
            const byRank = new Map((prev.achievementHistory ?? []).map((item) => [item.rankId, item]));
            for (const item of result.achievementHistory) if (!byRank.has(item.rankId)) byRank.set(item.rankId, item);
            if (nextRanks.length === (prev.unlockedRanks ?? []).length && byRank.size === (prev.achievementHistory ?? []).length) return prev;
            return { ...prev, unlockedRanks: nextRanks, achievementHistory: [...byRank.values()] };
          });
        } catch { failed = true; }
      }
      if (failed && !cancelled) timer = window.setTimeout(() => setChallengeSyncRetry((n) => n + 1), 15000);
    };
    void sync();
    const online = () => setChallengeSyncRetry((n) => n + 1);
    window.addEventListener('online', online);
    return () => { cancelled = true; window.clearTimeout(timer); window.removeEventListener('online', online); };
  }, [challengeCloudUid, user, store.completedChallengesByWeek, store.challengePlansByWeek,
    store.challengeOwnerUid, store.unlockedRanks, store.achievementHistory, challengeSyncRetry, store.challengeDifficulty]);

  // Load user cloud data once per verified sign-in
  useEffect(() => {
    if (!authReady || !user || !user.emailVerified) return;
    if (syncedUidRef.current === user.uid) return;
    syncedUidRef.current = user.uid;

    let cancelled = false;
    const syncFromCloud = async () => {
      setIsSyncing(true);
      try {
        const [remoteProfile, remoteWorkouts, remoteHabits, remoteRoutines] = await Promise.all([
          loadUserProfile(user.uid),
          loadUserWorkouts(user.uid),
          loadUserHabits(user.uid),
          loadCustomRoutines(user.uid),
        ]);
        if (cancelled) return;

        setStore((prev) => {
          const nextProfile = remoteProfile
            ? {
                ...remoteProfile,
                avatarDataUrl: remoteProfile.avatarDataUrl || '',
              }
            : prev.profile;
          const nextEntries = remoteWorkouts.length > 0 ? remoteWorkouts : prev.entries;
          const nextHabits = Object.keys(remoteHabits).length > 0 ? remoteHabits : prev.habitsByDate;
          const nextRoutines = remoteRoutines.length > 0 ? remoteRoutines : prev.customRoutines;
          return {
            ...prev,
            profile: nextProfile,
            entries: nextEntries,
            habitsByDate: nextHabits,
            customRoutines: nextRoutines,
            welcomeDismissed: true,
          };
        });

        if (!remoteProfile) {
          setIsFirstTimeOnboarding(true);
          setShowProfileModal(true);
        }
      } catch {
        // Offline fallback stays intact.
      } finally {
        if (!cancelled) setIsSyncing(false);
      }
    };

    void syncFromCloud();
    return () => {
      cancelled = true;
    };
  }, [authReady, user]);

  const showNotice = (message: string) => {
    setNotice(message);
    if (noticeTimeoutRef.current !== null) window.clearTimeout(noticeTimeoutRef.current);
    noticeTimeoutRef.current = window.setTimeout(() => setNotice(null), 3200);
  };

  const triggerDayPulse = (dateKey: string) => {
    setPulsingDateKey(null);
    window.requestAnimationFrame(() => {
      setPulsingDateKey(dateKey);
      if (pulseTimeoutRef.current !== null) window.clearTimeout(pulseTimeoutRef.current);
      pulseTimeoutRef.current = window.setTimeout(() => setPulsingDateKey(null), 420);
    });
  };

  const cells = useMemo(
    () => (viewMode === 'month' ? buildMonthGrid(anchorDate, todayKey) : buildWeekGrid(anchorDate, todayKey)),
    [anchorDate, viewMode, todayKey],
  );

  const activeWeekAnchor = useMemo(
    () => (selectedDateKey ? parseDateKey(selectedDateKey) : anchorDate),
    [selectedDateKey, anchorDate],
  );

  const weekStats = useMemo(
    () => getWeekProgress(store.entries, activeWeekAnchor),
    [store.entries, activeWeekAnchor],
  );

  const monthStats = useMemo(
    () => getMonthProgress(store.entries, anchorDate),
    [store.entries, anchorDate],
  );

  const streakDays = useMemo(
    () => countCompletedDaysInStreak(store.entries, todayKey),
    [store.entries, todayKey],
  );

  const isActiveWeekComplete = useMemo(
    () => isWeekFullyCompleted(store.entries, activeWeekAnchor),
    [store.entries, activeWeekAnchor],
  );

  const activeWeekLabel = useMemo(
    () => formatWeekRangeHeading(activeWeekAnchor),
    [activeWeekAnchor],
  );

  const monthLabel = useMemo(() => formatMonthHeading(anchorDate), [anchorDate]);

  const selectedDayEntries = useMemo(
    () => (selectedDateKey ? getEntriesForDate(store.entries, selectedDateKey) : []),
    [store.entries, selectedDateKey],
  );

  const activeHabitsList = store.customHabits && store.customHabits.length > 0
    ? store.customHabits
    : DAILY_HABITS;
  const activeDisplayName = store.profile?.name || user?.displayName || null;
  const activeAvatarUrl = store.profile?.avatarDataUrl || user?.photoURL || undefined;
  const dailyTasks = store.dailyTasks ?? [];
  const timerHistory = store.timerHistory ?? [];
  const notificationSettings: NotificationSettings =
    store.notifications ?? DEFAULT_NOTIFICATION_SETTINGS;
  const challengeDifficulty: ChallengeDifficulty =
    store.challengeDifficulty ??
    (store.profile?.fitnessLevel === 'beginner'
      ? 'easy'
      : store.profile?.fitnessLevel === 'pro'
        ? 'pro'
        : 'standard');

  const currentPlan = store.challengePlansByWeek?.[currentWeekId] ?? {
    difficulty: challengeDifficulty,
    rotation: Object.keys(store.challengePlansByWeek ?? {}).length ? weeklyRotation(currentWeekId) : 0,
  };

  const weeklyPoints = useMemo(
    () =>
      calculateGamificationSummary({
        entries: store.entries,
        habitsByDate: store.habitsByDate,
        activeHabits: activeHabitsList,
        timerHistory,
        completedChallengesByWeek: store.completedChallengesByWeek ?? {},
        unlockedRanks: store.unlockedRanks ?? [],
        challengeDifficulty: currentPlan.difficulty,
        challengeRotation: currentPlan.rotation,
        anchorDate: parseDateKey(todayKey),
      }),
    [
      store.entries,
      store.habitsByDate,
      activeHabitsList,
      timerHistory,
      store.completedChallengesByWeek,
      store.unlockedRanks,
      currentPlan.difficulty,
      currentPlan.rotation,
      todayKey,
    ],
  );

  // Save the plan and completed weekly tasks once per week.
  useEffect(() => {
    const completed = weeklyPoints.challenges.filter((task) => task.completed).map((task) => task.id);
    setStore((prev) => {
      const plans = prev.challengePlansByWeek ?? {};
      const records = prev.completedChallengesByWeek ?? {};
      const ids = records[currentWeekId] ?? [];
      const merged = [...new Set([...ids, ...completed])];
      if (plans[currentWeekId] && merged.length === ids.length) return prev;
      return { ...prev, challengePlansByWeek: { ...plans, [currentWeekId]: plans[currentWeekId] ?? currentPlan },
        completedChallengesByWeek: { ...records, [currentWeekId]: merged } };
    });
  }, [currentWeekId, currentPlan.difficulty, currentPlan.rotation, weeklyPoints.challenges]);

  // Persist newly unlocked ranks (+10 bonus points ONCE per tier) and show cool Rank-Up celebration!
  useEffect(() => {
    const basePoints = weeklyPoints.completedDayPoints + weeklyPoints.challengePoints + weeklyPoints.habitPoints;
    const prevUnlocked = store.unlockedRanks ?? [];
    const { unlockedRankIds, newlyUnlocked } = resolveUnlockedRanks(basePoints, prevUnlocked);
    if (newlyUnlocked.length === 0) return;

    const topNewRank = newlyUnlocked[newlyUnlocked.length - 1];
    const nextTotal = basePoints + unlockedRankIds.length * RANK_UP_BONUS_POINTS;
    const nowIso = new Date().toISOString();

    setStore((prev) => ({
      ...prev,
      unlockedRanks: unlockedRankIds,
      achievementHistory: [
        ...newlyUnlocked.map((r) => ({
          rankId: r.id,
          label: r.label,
          achievedAt: nowIso,
          bonusPoints: RANK_UP_BONUS_POINTS,
        })),
        ...(prev.achievementHistory ?? []),
      ].slice(0, 20),
    }));

    setConfettiTrigger((n) => n + 1);
    if (notificationSettings.soundEnabled) {
      playRankCelebrationSound();
    }
    const { nextRank } = getRankForPoints(nextTotal);
    setRankUpCelebration({
      rank: topNewRank,
      nextRank,
      totalPoints: nextTotal,
    });
    if (notificationSettings.enabled) {
      void sendBuildplanNotification(
        `Rank Up: ${topNewRank.label}!`,
        `Congratulations! You earned +${RANK_UP_BONUS_POINTS} bonus points (${nextTotal} total pts).`,
        `bp-rank-${topNewRank.id}`,
      );
    }
  }, [
    weeklyPoints.completedDayPoints,
    weeklyPoints.challengePoints,
    weeklyPoints.habitPoints,
    store.unlockedRanks,
    notificationSettings.enabled,
    notificationSettings.soundEnabled,
  ]);

  const leaderboardWeekPoints = useMemo(() => calculateGamificationSummary({
    entries: store.entries,
    habitsByDate: store.habitsByDate,
    activeHabits: activeHabitsList,
    timerHistory,
    completedChallengesByWeek: store.completedChallengesByWeek ?? {},
    unlockedRanks: store.unlockedRanks ?? [],
    challengeDifficulty: currentPlan.difficulty,
    challengeRotation: currentPlan.rotation,
    anchorDate: parseDateKey(todayKey),
  }), [store.entries, store.habitsByDate, activeHabitsList, timerHistory,
    store.completedChallengesByWeek, store.unlockedRanks, currentPlan.difficulty, currentPlan.rotation, todayKey]);

  const leaderboardMetrics = useMemo(
    () =>
      computeLeaderboardMetrics({
        entries: store.entries,
        habitsByDate: store.habitsByDate,
        activeHabits: activeHabitsList,
        weeklyPoints: leaderboardWeekPoints,
        completedChallengesByWeek: store.completedChallengesByWeek,
        currentStreak: streakDays,
        todayDate: parseDateKey(todayKey),
      }),
    [store.entries, store.habitsByDate, store.completedChallengesByWeek, activeHabitsList, leaderboardWeekPoints, streakDays, todayKey],
  );

  // Publish verified signed-in user's public non-PII Leaderboard score (debounced, skips no-ops)
  useEffect(() => {
    if (!canCloudSync || !user || !isOnline || leaderboardMetrics.totalPoints <= 0) return;
    const displayName = (activeDisplayName || 'Athlete').trim().slice(0, 80);
    const avatar = activeAvatarUrl || '';
    const key = [
      user.uid,
      displayName,
      avatar.length,
      leaderboardWeekPoints.rank.id,
      leaderboardMetrics.totalPoints,
      leaderboardMetrics.weeklyPoints,
      leaderboardMetrics.monthlyPoints,
      leaderboardMetrics.completedWorkouts,
      leaderboardMetrics.habitCompletions,
      leaderboardMetrics.currentStreak,
      leaderboardMetrics.weekKey,
      leaderboardMetrics.monthKey,
    ].join('|');
    if (lastLeaderboardKeyRef.current === key) return;

    const timer = window.setTimeout(() => {
      lastLeaderboardKeyRef.current = key;
      void upsertLeaderboardEntry(user.uid, {
        displayName,
        avatarDataUrl: avatar,
        rankId: leaderboardWeekPoints.rank.id,
        rankLabel: leaderboardWeekPoints.rank.label,
        ...leaderboardMetrics,
      })
        .then(() => {
          setLeaderboardSyncVersion((v) => v + 1);
        })
        .catch(() => {
          lastLeaderboardKeyRef.current = null;
        });
    }, 1500);

    return () => window.clearTimeout(timer);
  }, [
    canCloudSync,
    user,
    isOnline,
    activeDisplayName,
    activeAvatarUrl,
    leaderboardWeekPoints.rank.id,
    leaderboardWeekPoints.rank.label,
    leaderboardMetrics,
  ]);

  // Daily workout & habit reminder scheduler (checks every 30s while app is open)
  useEffect(() => {
    if (!notificationSettings.enabled) return;
    const checkReminders = () => {
      const now = new Date();
      const clock = `${pad2(now.getHours())}:${pad2(now.getMinutes())}`;
      const dayKey = formatDateKey(now);

      if (
        shouldFireReminder({
          enabled: notificationSettings.enabled,
          reminderEnabled: notificationSettings.workoutReminderEnabled,
          reminderTime: notificationSettings.workoutReminderTime,
          currentTimeHHMM: clock,
          todayKey: dayKey,
          lastFiredDate: firedRemindersRef.current.workout,
        })
      ) {
        firedRemindersRef.current.workout = dayKey;
        void sendBuildplanNotification(
          'BUILDPLAN Workout Reminder',
          'Complete today’s workout to earn +20 points toward your next rank!',
          'bp-daily-workout',
        );
      }

      if (
        shouldFireReminder({
          enabled: notificationSettings.enabled,
          reminderEnabled: notificationSettings.habitReminderEnabled,
          reminderTime: notificationSettings.habitReminderTime,
          currentTimeHHMM: clock,
          todayKey: dayKey,
          lastFiredDate: firedRemindersRef.current.habit,
        })
      ) {
        firedRemindersRef.current.habit = dayKey;
        void sendBuildplanNotification(
          'BUILDPLAN Daily Habits Reminder',
          'Check off your daily habits and keep your streak alive!',
          'bp-daily-habits',
        );
      }
    };

    checkReminders();
    const id = window.setInterval(checkReminders, 30_000);
    return () => window.clearInterval(id);
  }, [notificationSettings]);

  const checkWeekCelebration = (
    nextEntries: WorkoutEntry[],
    targetDateKey: string,
    currentCelebrated: string[],
  ) => {
    const targetDate = parseDateKey(targetDateKey);
    const weekId = getWeekId(targetDate);
    const done = isWeekFullyCompleted(nextEntries, targetDate);

    if (done && !currentCelebrated.includes(weekId)) {
      setConfettiTrigger((n) => n + 1);
      showNotice('Full week complete! Great consistency.');
      return [...currentCelebrated, weekId];
    }
    if (!done && currentCelebrated.includes(weekId)) {
      return currentCelebrated.filter((id) => id !== weekId);
    }
    return currentCelebrated;
  };

  const handleContinueOffline = () => {
    setStore((prev) => ({ ...prev, welcomeDismissed: true }));
    setShowWelcome(false);
    if (!store.profile?.onboardingCompleted) {
      setIsFirstTimeOnboarding(true);
      setShowProfileModal(true);
    }
  };

  const handleAuthSuccess = (isNewSignup: boolean, displayName?: string) => {
    setStore((prev) => ({
      ...prev,
      welcomeDismissed: true,
      profile: prev.profile
        ? prev.profile
        : displayName
          ? {
              name: displayName.slice(0, 80),
              goal: 'build_muscle',
              fitnessLevel: 'beginner',
              daysPerWeek: 5,
              onboardingCompleted: false,
              defaultTimerSeconds: 60,
            }
          : null,
    }));
    setShowWelcome(false);
    if (isNewSignup) {
      setIsFirstTimeOnboarding(true);
      setShowProfileModal(true);
    }
    showNotice(displayName ? `Welcome, ${displayName}!` : 'Signed in to BUILDPLAN.');
  };

  const handleSignOut = async () => {
    try {
      await signOutUser();
      setWelcomeMode('signin');
      setShowWelcome(true);
      showNotice('Signed out. Local workouts stay saved on this device.');
    } catch {
      showNotice('Could not sign out right now.');
    }
  };

  const handleSaveProfile = (profile: UserProfile) => {
    setStore((prev) => ({ ...prev, profile, welcomeDismissed: true }));
    setShowProfileModal(false);
    setIsFirstTimeOnboarding(false);
    showNotice(`Profile saved. Welcome, ${profile.name}!`);

    if (canCloudSync && user) {
      void saveUserProfile(user.uid, profile).catch(() => {
        showNotice('Saved locally. Cloud sync will retry when online.');
      });
    }
  };

  const handleDefaultTimerChange = (seconds: number) => {
    setStore((prev) => {
      if (!prev.profile) return prev;
      const updated: UserProfile = { ...prev.profile, defaultTimerSeconds: seconds };
      if (canCloudSync && user) {
        void saveUserProfile(user.uid, updated).catch(() => {});
      }
      return { ...prev, profile: updated };
    });
  };

  const handleLogTimerSession = (mode: TimerMode, durationSeconds: number) => {
    const log: TimerSessionLog = {
      id: createId('tm'),
      mode,
      durationSeconds,
      completedAt: new Date().toISOString(),
    };
    setStore((prev) => ({
      ...prev,
      timerHistory: [log, ...(prev.timerHistory ?? [])].slice(0, 40),
    }));
  };

  const handleClearTimerHistory = () => {
    setStore((prev) => ({ ...prev, timerHistory: [] }));
    showNotice('Timer history cleared.');
  };

  const handlePrev = () => {
    setTransitionDir('prev');
    setTransitionNonce((n) => n + 1);
    setAnchorDate((prev) =>
      viewMode === 'month' ? addMonths(prev, -1) : viewMode === 'week' ? addDays(prev, -7) : addDays(prev, -1),
    );
  };

  const handleNext = () => {
    setTransitionDir('next');
    setTransitionNonce((n) => n + 1);
    setAnchorDate((prev) =>
      viewMode === 'month' ? addMonths(prev, 1) : viewMode === 'week' ? addDays(prev, 7) : addDays(prev, 1),
    );
  };

  const handleToday = () => {
    setTransitionDir('fade');
    setTransitionNonce((n) => n + 1);
    setAnchorDate(new Date());
  };

  const handleChangeView = (mode: ViewMode) => {
    if (mode === viewMode) return;
    setTransitionDir('fade');
    setTransitionNonce((n) => n + 1);
    setViewMode(mode);
  };

  const handleAddEntry = (payload: Omit<WorkoutEntry, 'id' | 'createdAt' | 'updatedAt'>) => {
    const nowIso = new Date().toISOString();
    const newEntry: WorkoutEntry = {
      ...payload,
      id: createId('wo'),
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    setStore((prev) => {
      const nextEntries = [...prev.entries, newEntry];
      const celebratedWeeks = checkWeekCelebration(nextEntries, newEntry.date, prev.celebratedWeeks);
      return { ...prev, entries: nextEntries, celebratedWeeks };
    });

    if (canCloudSync && user) {
      void upsertWorkout(user.uid, newEntry).catch(() => {});
    }
    if (newEntry.completed) triggerDayPulse(newEntry.date);
    showNotice(`Added "${newEntry.title}".`);
  };

  const handleUpdateEntry = (
    entryId: string,
    payload: Omit<WorkoutEntry, 'id' | 'createdAt' | 'updatedAt'>,
  ) => {
    const nowIso = new Date().toISOString();
    let updatedEntry: WorkoutEntry | null = null;
    setStore((prev) => {
      const nextEntries = prev.entries.map((entry) => {
        if (entry.id !== entryId) return entry;
        updatedEntry = { ...entry, ...payload, updatedAt: nowIso };
        return updatedEntry;
      });
      const celebratedWeeks = checkWeekCelebration(nextEntries, payload.date, prev.celebratedWeeks);
      return { ...prev, entries: nextEntries, celebratedWeeks };
    });

    if (canCloudSync && user && updatedEntry) {
      void upsertWorkout(user.uid, updatedEntry).catch(() => {});
    }
    if (payload.completed) triggerDayPulse(payload.date);
    showNotice(`Updated "${payload.title}".`);
  };

  const handleDeleteEntry = (entryId: string) => {
    setStore((prev) => {
      const target = prev.entries.find((e) => e.id === entryId);
      const nextEntries = prev.entries.filter((e) => e.id !== entryId);
      const celebratedWeeks = target
        ? checkWeekCelebration(nextEntries, target.date, prev.celebratedWeeks)
        : prev.celebratedWeeks;
      return { ...prev, entries: nextEntries, celebratedWeeks };
    });

    if (canCloudSync && user) {
      void deleteWorkout(user.uid, entryId).catch(() => {});
    }
    showNotice('Workout removed.');
  };

  const handleToggleEntryComplete = (entryId: string, dateKey: string) => {
    let becameCompleted = false;
    let toggledEntry: WorkoutEntry | null = null;
    setStore((prev) => {
      const nextEntries = prev.entries.map((entry) => {
        if (entry.id !== entryId) return entry;
        const completed = !entry.completed;
        becameCompleted = completed;
        toggledEntry = { ...entry, completed, updatedAt: new Date().toISOString() };
        return toggledEntry;
      });
      const celebratedWeeks = checkWeekCelebration(nextEntries, dateKey, prev.celebratedWeeks);
      return { ...prev, entries: nextEntries, celebratedWeeks };
    });

    if (canCloudSync && user && toggledEntry) {
      void upsertWorkout(user.uid, toggledEntry).catch(() => {});
    }
    if (becameCompleted) triggerDayPulse(dateKey);
  };

  const handleApplyCustomRoutine = (routine: CustomRoutine) => {
    const weekKeys = new Set(buildWeekGrid(activeWeekAnchor).map((c) => c.dateKey));
    const removedIds = store.entries.filter((e) => weekKeys.has(e.date)).map((e) => e.id);
    const nextEntries = applyCustomRoutineToWeek(store.entries, routine.days, activeWeekAnchor, 'replace');
    const prevIds = new Set(store.entries.map((e) => e.id));
    const addedEntries = nextEntries.filter((e) => !prevIds.has(e.id));

    setStore((prev) => ({
      ...prev,
      entries: nextEntries,
      celebratedWeeks: prev.celebratedWeeks.filter((id) => id !== getWeekId(activeWeekAnchor)),
    }));

    if (canCloudSync && user) {
      void (async () => {
        try {
          for (const id of removedIds) await deleteWorkout(user.uid, id);
          await batchUpsertWorkouts(user.uid, addedEntries);
        } catch {
          // Local state stays safe.
        }
      })();
    }

    showNotice(`Applied "${routine.name}" to ${activeWeekLabel}.`);
  };

  const handleDeleteCustomRoutine = (routineId: string) => {
    setStore((prev) => ({
      ...prev,
      customRoutines: prev.customRoutines.filter((r) => r.id !== routineId),
    }));
    if (canCloudSync && user) {
      void deleteCustomRoutine(user.uid, routineId).catch(() => {});
    }
    showNotice('Uploaded plan removed.');
  };

  const handleImportPlan = (
    plan: ParsedPlanResult,
    savedRoutine: CustomRoutine | null,
    mode: 'replace' | 'merge' | 'save-only',
  ) => {
    let addedEntries: WorkoutEntry[] = [];
    let removedIds: string[] = [];

    setStore((prev) => {
      const nextRoutines = savedRoutine
        ? [savedRoutine, ...prev.customRoutines].slice(0, 20)
        : prev.customRoutines;

      let nextEntries = prev.entries;

      if (mode !== 'save-only') {
        if (plan.datedEntries.length > 0) {
          const nowIso = new Date().toISOString();
          const imported: WorkoutEntry[] = plan.datedEntries.map((de) => ({
            id: createId('wo'),
            date: de.date,
            title: de.title,
            exercises: de.exercises.map((ex, idx) => ({
              id: createId(`ex${idx}`),
              name: ex.name,
              setsReps: ex.setsReps,
            })),
            notes: de.notes,
            completed: false,
            isRestDay: de.isRestDay,
            createdAt: nowIso,
            updatedAt: nowIso,
          }));
          addedEntries = imported;
          nextEntries = [...prev.entries, ...imported];
        } else if (plan.days.length > 0) {
          const weekKeys = new Set(buildWeekGrid(activeWeekAnchor).map((c) => c.dateKey));
          removedIds = prev.entries.filter((e) => weekKeys.has(e.date)).map((e) => e.id);
          const prevIds = new Set(prev.entries.map((e) => e.id));
          nextEntries = applyCustomRoutineToWeek(prev.entries, plan.days, activeWeekAnchor, mode);
          addedEntries = nextEntries.filter((e) => !prevIds.has(e.id));
        }
      }

      return { ...prev, customRoutines: nextRoutines, entries: nextEntries };
    });

    if (canCloudSync && user) {
      void (async () => {
        try {
          if (savedRoutine) await saveCustomRoutine(user.uid, savedRoutine);
          for (const id of removedIds) await deleteWorkout(user.uid, id);
          if (addedEntries.length > 0) await batchUpsertWorkouts(user.uid, addedEntries);
        } catch {
          // Local copy preserved.
        }
      })();
    }

    showNotice(
      mode === 'save-only'
        ? `Saved "${plan.name}" to your plans.`
        : `Imported "${plan.name}" into BUILDPLAN.`,
    );
  };

  const handleToggleHabit = (habitId: string, dateKey: string) => {
    let nextList: string[] = [];
    setStore((prev) => {
      const current = prev.habitsByDate[dateKey] ?? [];
      nextList = current.includes(habitId)
        ? current.filter((id) => id !== habitId)
        : [...current, habitId];
      return {
        ...prev,
        habitsByDate: { ...prev.habitsByDate, [dateKey]: nextList },
      };
    });

    if (canCloudSync && user) {
      void saveHabitLog(user.uid, dateKey, nextList).catch(() => {});
    }
  };

  const handleUpdateHabits = (nextHabits: HabitTip[]) => {
    setStore((prev) => ({ ...prev, customHabits: nextHabits }));
  };

  const handleSaveDailyTasks = (nextTasks: DailyRoutineTask[]) => {
    setStore((prev) => ({ ...prev, dailyTasks: nextTasks }));
  };

  const handleToggleChallenge = (challengeId: string) => {
    if (!weeklyPoints.challenges.some((task) => task.id === challengeId && !task.completed)) return;
    setStore((prev) => {
      const map = prev.completedChallengesByWeek ?? {};
      const ids = new Set(map[currentWeekId] ?? []);
      ids.add(challengeId);
      return { ...prev, completedChallengesByWeek: { ...map, [currentWeekId]: [...ids] } };
    });
    showNotice('Challenge task completed! +5 pts');
  };

  const handleCompleteDailyWorkoutTask = () => {
    const date = formatDhakaDateKey();
    const week = getWeekId(parseDateKey(date));
    const taskId = 'day_' + date;
    const ids = store.completedChallengesByWeek?.[week] ?? [];
    if (getDailyWorkoutTask(date, ids, store.dailyWorkoutTask).completedAt) return;
    setStore((prev) => {
      const map = prev.completedChallengesByWeek ?? {};
      const current = map[week] ?? [];
      if (getDailyWorkoutTask(date, current, prev.dailyWorkoutTask).completedAt) return prev;
      return { ...prev, completedChallengesByWeek: { ...map, [week]: [...current, taskId] } };
    });
    showNotice('Workout task completed! +5 pts');
  };

  const handleChangeChallengeDifficulty = (difficulty: ChallengeDifficulty) => {
    setStore((prev) => ({ ...prev, challengeDifficulty: difficulty }));
  };

  const handleSaveNotifications = (next: NotificationSettings) => {
    setStore((prev) => ({ ...prev, notifications: next }));
    showNotice('Notification preferences saved.');
  };

  const handleStartTimer = (seconds: number) => {
    setTimerTrigger({ seconds, nonce: Date.now() });
    setSelectedDateKey(null);
    navigateTo('/timer');
  };

  const returnLabels: Record<AppRoute, string> = {
    '/calendar': 'Return to Calendar',
    '/timer': 'Return to Rest Timer',
    '/habits': 'Return to Daily Habits',
    '/routine': 'Return to Routine',
    '/leaderboard': 'Return to Leaderboard',
  };

  const launchPrompt = (
    <NotificationLaunchPrompt
      userId={authReady ? user?.uid ?? null : null}
      onEnable={() => {
        setStore((prev) => ({
          ...prev,
          notifications: { ...DEFAULT_NOTIFICATION_SETTINGS, ...prev.notifications, enabled: true },
        }));
      }}
    />
  );

  if (!authReady) {
    return <div role="status" className="flex min-h-screen items-center justify-center text-[var(--bp-muted)]">Loading BUILDPLAN…</div>;
  }

  if (showWelcome) {
    return (
      <>
      <WelcomeScreen
        initialMode={welcomeMode}
        onContinueOffline={handleContinueOffline}
        onAuthSuccess={handleAuthSuccess}
        onReturnToApp={
          user
            ? () => {
                setShowWelcome(false);
              }
            : undefined
        }
        returnLabel={activeRoute === '/calendar' ? 'Continue to BUILDPLAN' : returnLabels[activeRoute]}
      />
      {launchPrompt}
      </>
    );
  }

  return (
    <div id="top" className="min-h-screen bg-transparent text-[#F4F8FF]">
      {launchPrompt}
      <ConfettiCanvas trigger={confettiTrigger} />
      <Header
        theme={theme}
        onThemeChange={setTheme}
        activeRoute={activeRoute}
        onNavigate={navigateTo}
        userDisplayName={activeDisplayName}
        userEmail={user?.email ?? null}
        avatarDataUrl={activeAvatarUrl}
        avatarFallbackUrl={user?.photoURL ?? undefined}
        isSignedIn={Boolean(user)}
        showLeaderboard
        notificationsEnabled={notificationSettings.enabled}
        onOpenProfile={() => {
          setIsFirstTimeOnboarding(false);
          setShowProfileModal(true);
        }}
        onOpenUpload={() => setShowUploadModal(true)}
        onOpenWelcome={() => {
          setWelcomeMode('welcome');
          setShowWelcome(true);
        }}
        onOpenNotifications={() => setShowNotificationsModal(true)}
        onOpenAbout={() => setShowAboutModal(true)}
        onSignOut={handleSignOut}
      />

      <main className="mx-auto max-w-[1360px] px-4 py-5 sm:px-6 lg:px-8 lg:py-6">
        {/* Email Verification Notice */}
        {user && !user.emailVerified && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--bp-accent)]/45 bg-[var(--bp-strong)]/15 px-4 py-3 text-xs text-[#F2F6FA]">
            <div className="flex items-center gap-2.5">
              <MailCheck className="h-4 w-4 shrink-0 text-[var(--bp-accent)]" aria-hidden="true" />
              <span>
                Verify <strong>{user.email}</strong> to enable cloud sync across PC, Android, and Apple. Your data is safe locally in the meantime.
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  void resendVerificationEmail(user)
                    .then(() => showNotice('Verification email sent.'))
                    .catch(() => showNotice('Please wait a moment before resending.'));
                }}
                className="font-semibold text-[var(--bp-accent)] hover:underline"
              >
                Resend email
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => {
                  void user.reload().then(() => {
                    setUser(auth.currentUser);
                    if (auth.currentUser?.emailVerified) {
                      showNotice('Email verified! Cloud sync is now active.');
                    } else {
                      showNotice('Still waiting for email verification.');
                    }
                  });
                }}
                className="font-semibold text-[#2ECC71] hover:underline"
              >
                Refresh status
              </button>
            </div>
          </div>
        )}

        {/* Active Page Route */}
        {activeRoute === '/calendar' && (
          <div className="space-y-5">
            {(store.profile || user) && (
              <div className="bm-animate-header bp-card flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-5 py-3.5">
                <div className="flex min-w-0 items-center gap-3.5">
                  <button
                    type="button"
                    onClick={() => {
                      setIsFirstTimeOnboarding(false);
                      setShowProfileModal(true);
                    }}
                    aria-label="Edit profile and photo"
                    className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[var(--bp-accent)]/65 bg-[var(--bp-surface-2)] shadow-[0_0_12px_rgba(0,136,255,0.28)] transition-transform hover:scale-105"
                  >
                    <AvatarImage src={activeAvatarUrl} fallbackSrc={user?.photoURL} fallback={<UserIcon className="h-5 w-5 text-[var(--bp-accent-light)]" aria-hidden="true" />} />
                  </button>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#F4F8FF]">
                      Welcome back{activeDisplayName ? `, ${activeDisplayName}` : ''}
                      {isSyncing ? ' · Syncing…' : ''}
                    </p>
                    {store.profile && (
                      <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-[var(--bp-muted)]">
                        <span className="text-[var(--bp-accent)]">
                          {(store.profile.goals && store.profile.goals.length > 0
                            ? store.profile.goals
                            : [store.profile.goal]
                          )
                            .map((g) => GOAL_LABELS[g])
                            .join(', ')}
                        </span>
                        {store.profile.age && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">{store.profile.age} yrs</span>
                          </>
                        )}
                        {store.profile.bodyWeight && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{store.profile.bodyWeight}</span>
                          </>
                        )}
                        {store.profile.bodyHeight && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{store.profile.bodyHeight}</span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span className="capitalize">{store.profile.fitnessLevel}</span>
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowUploadModal(true)}
                    className="bm-btn-secondary inline-flex min-h-[36px] items-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-xs font-semibold"
                  >
                    <Upload className="h-3.5 w-3.5 text-[var(--bp-accent)]" aria-hidden="true" />
                    <span>Upload plan</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsFirstTimeOnboarding(false);
                      setShowProfileModal(true);
                    }}
                    className="bm-btn-secondary inline-flex min-h-[36px] items-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-xs font-semibold"
                  >
                    <UserIcon className="h-3.5 w-3.5 text-[var(--bp-accent)]" aria-hidden="true" />
                    <span>Edit profile</span>
                  </button>
                </div>
              </div>
            )}

            <ProgressSummary
              weekStats={weekStats}
              monthStats={monthStats}
              streakDays={streakDays}
              isWeekComplete={isActiveWeekComplete}
              monthLabel={monthLabel}
            />

            <RankCard
              weekLabel={formatWeekRangeHeading(parseDateKey(todayKey))}
              summary={weeklyPoints}
              challengeDifficulty={challengeDifficulty}
              assignedDifficulty={currentPlan.difficulty}
              onChangeDifficulty={handleChangeChallengeDifficulty}
              onToggleChallenge={handleToggleChallenge}
              dailyWorkoutTask={dailyWorkoutTask}
              onCompleteDailyWorkoutTask={handleCompleteDailyWorkoutTask}
            />

            <CalendarGrid
              anchorDate={anchorDate}
              viewMode={viewMode}
              cells={cells}
              entries={store.entries}
              selectedDateKey={selectedDateKey}
              pulsingDateKey={pulsingDateKey}
              transitionDir={transitionDir}
              transitionNonce={transitionNonce}
              isActiveWeekComplete={isActiveWeekComplete}
              onChangeView={handleChangeView}
              onPrev={handlePrev}
              onNext={handleNext}
              onToday={handleToday}
              onSelectDay={setSelectedDateKey}
              onToggleEntryComplete={handleToggleEntryComplete}
              onDeleteEntry={handleDeleteEntry}
              onStartTimer={handleStartTimer}
              onQuickAddToday={() => setSelectedDateKey(todayKey)}
            />
          </div>
        )}

        {activeRoute === '/timer' && (
          <TimerPage
            defaultSeconds={store.profile?.defaultTimerSeconds ?? 60}
            externalTrigger={timerTrigger}
            history={timerHistory}
            onDefaultChange={handleDefaultTimerChange}
            onLogSession={handleLogTimerSession}
            onClearHistory={handleClearTimerHistory}
          />
        )}

        {activeRoute === '/habits' && (
          <HabitsPage
            habits={activeHabitsList}
            habitsByDate={store.habitsByDate}
            activeDateKey={habitsDateKey}
            todayKey={todayKey}
            onToggleHabit={handleToggleHabit}
            onChangeDate={setHabitsDateKey}
            onUpdateHabits={handleUpdateHabits}
          />
        )}

        {activeRoute === '/routine' && (
          <RoutinePage
            tasks={dailyTasks}
            activeWeekLabel={activeWeekLabel}
            customRoutines={store.customRoutines}
            onSaveTasks={handleSaveDailyTasks}
            onApplyCustom={handleApplyCustomRoutine}
            onDeleteCustom={handleDeleteCustomRoutine}
            onOpenUpload={() => setShowUploadModal(true)}
          />
        )}

        {activeRoute === '/leaderboard' && (
          <LeaderboardPage
            isSignedIn={Boolean(user)}
            isOnline={isOnline}
            isEmailVerified={Boolean(user?.emailVerified)}
            currentUserId={user?.uid ?? null}
            myDisplayName={activeDisplayName || 'BUILDPLAN Athlete'}
            myAvatarUrl={activeAvatarUrl}
            myAvatarFallbackUrl={user?.photoURL ?? undefined}
            myRankId={leaderboardWeekPoints.rank.id}
            myRankLabel={leaderboardWeekPoints.rank.label}
            myMetrics={leaderboardMetrics}
            syncVersion={leaderboardSyncVersion}
            onOpenSignIn={() => {
              setWelcomeMode('signin');
              setShowWelcome(true);
            }}
          />
        )}
      </main>

      <footer className="mt-10 border-t border-[var(--bp-border)]/60 py-6">
        <div className="mx-auto flex max-w-[1360px] flex-col items-start justify-between gap-2 px-4 text-xs text-[var(--bp-muted)] sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <p className="flex flex-wrap items-center gap-x-2">
            <span>BUILDPLAN · Plan Smart. Build Stronger.</span>
            <span aria-hidden="true">·</span>
            <span>Created by ARIF</span>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => setShowAboutModal(true)}
              className="font-semibold text-[var(--bp-accent)] hover:underline"
            >
              About
            </button>
          </p>
          <p>
            {canCloudSync
              ? 'Synced privately to your account and cached offline.'
              : 'Saved locally on this device. Sign in to sync across devices.'}
          </p>
        </div>
      </footer>

      {/* Day Detail Drawer / Bottom Sheet */}
      {selectedDateKey && (
        <DayPanel
          dateKey={selectedDateKey}
          entries={selectedDayEntries}
          defaultLevel={store.profile?.fitnessLevel ?? 'beginner'}
          onClose={() => setSelectedDateKey(null)}
          onAddEntry={handleAddEntry}
          onUpdateEntry={handleUpdateEntry}
          onDeleteEntry={handleDeleteEntry}
          onToggleComplete={handleToggleEntryComplete}
          onStartTimer={handleStartTimer}
        />
      )}

      {/* Profile & Onboarding Modal */}
      {showProfileModal && (
        <ProfileOnboardingModal
          initialProfile={store.profile}
          defaultName={user?.displayName ?? ''}
          isFirstTime={isFirstTimeOnboarding}
          onSave={handleSaveProfile}
          onClose={() => {
            setShowProfileModal(false);
            setIsFirstTimeOnboarding(false);
          }}
          onOpenPlanUpload={() => {
            setShowProfileModal(false);
            setShowUploadModal(true);
          }}
        />
      )}

      {/* Plan File Upload Modal */}
      {showUploadModal && (
        <PlanUploadModal
          activeWeekLabel={activeWeekLabel}
          currentEntries={store.entries}
          onClose={() => setShowUploadModal(false)}
          onImportPlan={handleImportPlan}
        />
      )}

      {/* Notifications & Reminders Modal */}
      {showNotificationsModal && (
        <NotificationsModal
          settings={notificationSettings}
          onSave={handleSaveNotifications}
          onClose={() => setShowNotificationsModal(false)}
        />
      )}

      {/* About BUILDPLAN Modal */}
      {showAboutModal && (
        <AboutModal onClose={() => setShowAboutModal(false)} />
      )}

      {/* Cool Rank-Up Celebration Modal */}
      {rankUpCelebration && (
        <RankUpModal
          rank={rankUpCelebration.rank}
          nextRank={rankUpCelebration.nextRank}
          bonusPoints={RANK_UP_BONUS_POINTS}
          totalPoints={rankUpCelebration.totalPoints}
          onClose={() => setRankUpCelebration(null)}
        />
      )}

      {/* Subtle Toast Notice */}
      {notice && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 right-4 z-40 max-w-sm rounded-xl border border-[#22C55E]/50 bg-[var(--bp-surface)] px-4 py-3 text-sm font-medium text-[#F4F8FF] shadow-xl"
        >
          {notice}
        </div>
      )}

      <OfflineBanner />
    </div>
  );
}
