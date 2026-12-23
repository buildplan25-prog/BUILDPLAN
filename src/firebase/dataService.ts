import {
  GoogleAuthProvider,
  OAuthProvider,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './config';
import { isSafeAvatarDataUrl } from '../utils/avatar';
import type {
  CustomRoutine,
  FitnessGoal,
  FitnessLevel,
  LeaderboardEntry,
  RankTierId,
  UserProfile,
  WorkoutEntry,
} from '../types/workout';

const VALID_GOALS: FitnessGoal[] = ['build_muscle', 'lose_fat', 'stay_fit', 'strength', 'custom'];
const VALID_LEVELS: FitnessLevel[] = ['beginner', 'intermediate', 'advanced', 'pro'];
const VALID_RANKS: RankTierId[] = [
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
];

function tsToIso(value: unknown): string {
  if (value && typeof value === 'object' && 'toDate' in value && typeof (value as Timestamp).toDate === 'function') {
    return (value as Timestamp).toDate().toISOString();
  }
  if (typeof value === 'string') return value;
  return new Date().toISOString();
}

export function formatAuthError(error: unknown, providerLabel: string): string {
  const code =
    error && typeof error === 'object' && 'code' in error ? String((error as { code: unknown }).code) : '';

  switch (code) {
    case 'auth/popup-closed-by-user':
      return 'Sign-in popup was closed before finishing.';
    case 'auth/cancelled-popup-request':
      return 'Another sign-in window is already open.';
    case 'auth/popup-blocked':
      return 'Your browser blocked the sign-in popup. Please allow popups for this site and try again.';
    case 'auth/operation-not-allowed':
      return `${providerLabel} sign-in is not enabled yet in the Firebase Console. Enable it under Authentication → Sign-in method, or sign in with Google or continue offline.`;
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Incorrect email or password. Please check your details and try again.';
    case 'auth/email-already-in-use':
      return 'An account already exists with this email. Switch to Sign In to log in.';
    case 'auth/weak-password':
      return 'Please choose a password with at least 6 characters.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/network-request-failed':
      return 'No internet connection. You can continue offline and sync later.';
    case 'auth/unauthorized-domain':
      return 'This domain is not authorized yet in Firebase Authentication settings.';
    default:
      return error instanceof Error
        ? error.message.replace(/^Firebase:\s*/i, '')
        : `${providerLabel} sign-in could not be completed.`;
  }
}

export async function signInWithGoogle(): Promise<User> {
  const provider = new GoogleAuthProvider();
  const cred = await signInWithPopup(auth, provider);
  return cred.user;
}

export async function signInWithApple(): Promise<User> {
  const provider = new OAuthProvider('apple.com');
  provider.addScope('email');
  provider.addScope('name');
  const cred = await signInWithPopup(auth, provider);
  return cred.user;
}

export async function signInWithMicrosoft(): Promise<User> {
  const provider = new OAuthProvider('microsoft.com');
  const cred = await signInWithPopup(auth, provider);
  return cred.user;
}

export async function signInWithEmail(email: string, password: string): Promise<User> {
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  return cred.user;
}

export async function signUpWithEmail(email: string, password: string, displayName: string): Promise<User> {
  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
  const cleanName = displayName.trim().slice(0, 80);
  // Run profile name update and verification email in the background so signup enters the app immediately.
  if (cleanName) {
    void updateProfile(cred.user, { displayName: cleanName }).catch(() => {});
  }
  void sendEmailVerification(cred.user).catch(() => {});
  return cred.user;
}

export async function resendVerificationEmail(user: User): Promise<void> {
  await sendEmailVerification(user);
}

export async function sendPasswordReset(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim());
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

function clampProfilePayload(uid: string, profile: UserProfile, isCreate: boolean) {
  const goal = VALID_GOALS.includes(profile.goal) ? profile.goal : 'stay_fit';
  const rawGoals = Array.isArray(profile.goals) && profile.goals.length > 0
    ? profile.goals.filter((g): g is FitnessGoal => VALID_GOALS.includes(g))
    : [goal];
  const goals = Array.from(new Set(rawGoals)).slice(0, 5);
  const safeGoals = goals.length > 0 ? goals : [goal];
  const fitnessLevel = VALID_LEVELS.includes(profile.fitnessLevel) ? profile.fitnessLevel : 'beginner';
  const payload: Record<string, unknown> = {
    userId: uid,
    name: (profile.name.trim() || 'Athlete').slice(0, 80),
    goal: safeGoals[0],
    goals: safeGoals,
    fitnessLevel,
    daysPerWeek: Math.max(1, Math.min(7, Math.round(profile.daysPerWeek || 5))),
    onboardingCompleted: Boolean(profile.onboardingCompleted),
    defaultTimerSeconds: Math.max(5, Math.min(3600, Math.round(profile.defaultTimerSeconds || 60))),
    updatedAt: serverTimestamp(),
  };

  if (typeof profile.age === 'number' && profile.age >= 10 && profile.age <= 110) {
    payload.age = Math.round(profile.age);
  }
  if (profile.bodyWeight !== undefined) {
    payload.bodyWeight = profile.bodyWeight.trim().slice(0, 32);
  }
  if (profile.bodyHeight !== undefined) {
    payload.bodyHeight = profile.bodyHeight.trim().slice(0, 32);
  }
  if (profile.bodyType !== undefined) {
    payload.bodyType = profile.bodyType.trim().slice(0, 40);
  }
  if (profile.avatarDataUrl !== undefined) {
    payload.avatarDataUrl = isSafeAvatarDataUrl(profile.avatarDataUrl) ? profile.avatarDataUrl : '';
  }
  if (profile.goalNote !== undefined) {
    payload.goalNote = profile.goalNote.trim().slice(0, 300);
  }
  if (isCreate) {
    payload.createdAt = serverTimestamp();
  }
  return payload;
}

export async function loadUserProfile(uid: string): Promise<UserProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    const d = snap.data();
    const primaryGoal = VALID_GOALS.includes(d.goal as FitnessGoal) ? (d.goal as FitnessGoal) : 'stay_fit';
    const loadedGoals = Array.isArray(d.goals)
      ? d.goals.filter((g): g is FitnessGoal => typeof g === 'string' && VALID_GOALS.includes(g as FitnessGoal)).slice(0, 5)
      : [primaryGoal];
    return {
      name: typeof d.name === 'string' ? d.name : 'Athlete',
      age: typeof d.age === 'number' ? d.age : undefined,
      bodyWeight: typeof d.bodyWeight === 'string' ? d.bodyWeight : undefined,
      bodyHeight: typeof d.bodyHeight === 'string' ? d.bodyHeight : undefined,
      bodyType: typeof d.bodyType === 'string' ? d.bodyType : undefined,
      avatarDataUrl: isSafeAvatarDataUrl(d.avatarDataUrl) ? d.avatarDataUrl : undefined,
      goal: loadedGoals[0] ?? primaryGoal,
      goals: loadedGoals.length > 0 ? loadedGoals : [primaryGoal],
      goalNote: typeof d.goalNote === 'string' ? d.goalNote : undefined,
      fitnessLevel: VALID_LEVELS.includes(d.fitnessLevel as FitnessLevel)
        ? (d.fitnessLevel as FitnessLevel)
        : 'beginner',
      daysPerWeek: typeof d.daysPerWeek === 'number' ? d.daysPerWeek : 5,
      onboardingCompleted: Boolean(d.onboardingCompleted),
      defaultTimerSeconds: typeof d.defaultTimerSeconds === 'number' ? d.defaultTimerSeconds : 60,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveUserProfile(uid: string, profile: UserProfile): Promise<void> {
  const path = `users/${uid}`;
  try {
    const ref = doc(db, 'users', uid);
    const existing = await getDoc(ref);
    if (existing.exists()) {
      const payload = clampProfilePayload(uid, profile, false);
      await setDoc(ref, { ...payload, createdAt: existing.data().createdAt }, { merge: false });
    } else {
      const payload = clampProfilePayload(uid, profile, true);
      await setDoc(ref, payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadUserWorkouts(uid: string): Promise<WorkoutEntry[]> {
  const path = `users/${uid}/workouts`;
  try {
    const q = query(collection(db, path), where('userId', '==', uid), limit(300));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        date: String(data.date),
        title: String(data.title),
        exercises: Array.isArray(data.exercises) ? data.exercises.slice(0, 30) : [],
        notes: typeof data.notes === 'string' ? data.notes : '',
        completed: Boolean(data.completed),
        isRestDay: Boolean(data.isRestDay),
        createdAt: tsToIso(data.createdAt),
        updatedAt: tsToIso(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

function buildWorkoutPayload(uid: string, entry: WorkoutEntry, isCreate: boolean) {
  const exercises = entry.exercises.slice(0, 30).map((ex) => ({
    id: String(ex.id).slice(0, 64),
    name: String(ex.name).trim().slice(0, 100),
    setsReps: String(ex.setsReps).trim().slice(0, 64),
    ...(ex.level && VALID_LEVELS.includes(ex.level) ? { level: ex.level } : {}),
  }));
  const payload: Record<string, unknown> = {
    userId: uid,
    date: entry.date,
    title: entry.title.trim().slice(0, 100),
    exercises,
    notes: entry.notes.trim().slice(0, 500),
    completed: Boolean(entry.completed),
    isRestDay: Boolean(entry.isRestDay),
    updatedAt: serverTimestamp(),
  };
  if (isCreate) payload.createdAt = serverTimestamp();
  return payload;
}

export async function upsertWorkout(uid: string, entry: WorkoutEntry): Promise<void> {
  const path = `users/${uid}/workouts/${entry.id}`;
  try {
    const ref = doc(db, 'users', uid, 'workouts', entry.id);
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await setDoc(ref, { ...buildWorkoutPayload(uid, entry, false), createdAt: existing.data().createdAt });
    } else {
      await setDoc(ref, buildWorkoutPayload(uid, entry, true));
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function batchUpsertWorkouts(uid: string, entries: WorkoutEntry[]): Promise<void> {
  if (entries.length === 0) return;
  const path = `users/${uid}/workouts`;
  try {
    const batch = writeBatch(db);
    for (const entry of entries.slice(0, 100)) {
      const ref = doc(db, 'users', uid, 'workouts', entry.id);
      batch.set(ref, buildWorkoutPayload(uid, entry, true));
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteWorkout(uid: string, workoutId: string): Promise<void> {
  const path = `users/${uid}/workouts/${workoutId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'workouts', workoutId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function loadUserHabits(uid: string): Promise<Record<string, string[]>> {
  const path = `users/${uid}/habits`;
  try {
    const q = query(collection(db, path), where('userId', '==', uid), limit(90));
    const snap = await getDocs(q);
    const result: Record<string, string[]> = {};
    snap.docs.forEach((d) => {
      const data = d.data();
      if (Array.isArray(data.completedIds)) {
        result[d.id] = data.completedIds.filter((id): id is string => typeof id === 'string').slice(0, 20);
      }
    });
    return result;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveHabitLog(uid: string, dateKey: string, completedIds: string[]): Promise<void> {
  const path = `users/${uid}/habits/${dateKey}`;
  try {
    await setDoc(doc(db, 'users', uid, 'habits', dateKey), {
      userId: uid,
      date: dateKey,
      completedIds: completedIds.slice(0, 20),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadCustomRoutines(uid: string): Promise<CustomRoutine[]> {
  const path = `users/${uid}/customRoutines`;
  try {
    const q = query(collection(db, path), where('userId', '==', uid), limit(20));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        name: String(data.name),
        sourceFile: typeof data.sourceFile === 'string' ? data.sourceFile : '',
        days: Array.isArray(data.days) ? data.days.slice(0, 7) : [],
        createdAt: tsToIso(data.createdAt),
        updatedAt: tsToIso(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveCustomRoutine(uid: string, routine: CustomRoutine): Promise<void> {
  const path = `users/${uid}/customRoutines/${routine.id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'customRoutines', routine.id), {
      userId: uid,
      name: routine.name.trim().slice(0, 100),
      sourceFile: routine.sourceFile.trim().slice(0, 120),
      days: routine.days.slice(0, 7),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCustomRoutine(uid: string, routineId: string): Promise<void> {
  const path = `users/${uid}/customRoutines/${routineId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'customRoutines', routineId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function loadLeaderboard(maxCount = 50): Promise<LeaderboardEntry[]> {
  const path = 'leaderboard';
  const safeLimit = Math.max(1, Math.min(50, Math.round(maxCount)));
  try {
    const q = query(
      collection(db, path),
      where('totalPoints', '>=', 0),
      orderBy('totalPoints', 'desc'),
      limit(safeLimit),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      const rawRank = String(data.rankId || 'rookie') as RankTierId;
      const num = (v: unknown, max: number) =>
        typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(max, Math.round(v))) : 0;
      return {
        userId: String(data.userId || d.id),
        displayName: typeof data.displayName === 'string' && data.displayName.trim()
          ? data.displayName.trim().slice(0, 80)
          : 'Athlete',
        avatarDataUrl: isSafeAvatarDataUrl(data.avatarDataUrl) ? data.avatarDataUrl : '',
        rankId: VALID_RANKS.includes(rawRank) ? rawRank : 'rookie',
        rankLabel: typeof data.rankLabel === 'string' && data.rankLabel.trim()
          ? data.rankLabel.trim().slice(0, 32)
          : 'Rookie',
        totalPoints: num(data.totalPoints, 100000),
        weeklyPoints: num(data.weeklyPoints, 2000),
        monthlyPoints: num(data.monthlyPoints, 10000),
        completedWorkouts: num(data.completedWorkouts, 5000),
        habitCompletions: num(data.habitCompletions, 50000),
        currentStreak: num(data.currentStreak, 3650),
        weekKey: typeof data.weekKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(data.weekKey)
          ? data.weekKey
          : '',
        monthKey: typeof data.monthKey === 'string' && /^\d{4}-\d{2}$/.test(data.monthKey)
          ? data.monthKey
          : '',
        updatedAt: tsToIso(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function loadOwnLeaderboardProgress(uid: string) {
  const snapshot = await getDoc(doc(db, 'leaderboard', uid));
  const data = snapshot.data();
  const count = (value: unknown) => typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0;
  return {
    total: count(data?.totalPoints),
    weekly: count(data?.weeklyPoints),
    monthly: count(data?.monthlyPoints),
    weekKey: typeof data?.weekKey === 'string' ? data.weekKey : '',
    monthKey: typeof data?.monthKey === 'string' ? data.monthKey : '',
  };
}

export async function upsertLeaderboardEntry(
  uid: string,
  entry: {
    displayName: string;
    avatarDataUrl?: string;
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
  },
): Promise<number> {
  const path = `leaderboard/${uid}`;
  try {
    const safeRank = VALID_RANKS.includes(entry.rankId) ? entry.rankId : 'rookie';
    const safeAvatar = entry.avatarDataUrl && isSafeAvatarDataUrl(entry.avatarDataUrl)
      ? entry.avatarDataUrl : '';
    return await runTransaction(db, async (transaction) => {
      const ref = doc(db, 'leaderboard', uid);
      const snapshot = await transaction.get(ref);
      const previous = snapshot.data();
      const oldTotal = typeof previous?.totalPoints === 'number' ? previous.totalPoints : 0;
      const incoming = Math.max(0, Math.round(entry.totalPoints || 0));
      const totalPoints = Math.max(oldTotal, incoming);
      const keepRank = oldTotal > incoming;
      const previousRank = previous?.rankId as RankTierId;
      transaction.set(ref, {
        userId: uid,
        displayName: (entry.displayName.trim() || 'Athlete').slice(0, 80),
        avatarDataUrl: safeAvatar,
        rankId: keepRank && VALID_RANKS.includes(previousRank) ? previousRank : safeRank,
        rankLabel: keepRank && typeof previous?.rankLabel === 'string'
          ? previous.rankLabel : (entry.rankLabel.trim() || 'Rookie').slice(0, 32),
        totalPoints,
        weeklyPoints: Math.max(0, Math.min(2000, Math.round(entry.weeklyPoints || 0)),
          previous?.weekKey === entry.weekKey ? Number(previous.weeklyPoints) || 0 : 0),
        monthlyPoints: Math.max(0, Math.min(10000, Math.round(entry.monthlyPoints || 0)),
          previous?.monthKey === entry.monthKey ? Number(previous.monthlyPoints) || 0 : 0),
        completedWorkouts: Math.max(Number(previous?.completedWorkouts) || 0, Math.max(0, Math.min(5000, Math.round(entry.completedWorkouts || 0)))),
        habitCompletions: Math.max(Number(previous?.habitCompletions) || 0, Math.max(0, Math.min(50000, Math.round(entry.habitCompletions || 0)))),
        currentStreak: Math.max(0, Math.min(3650, Math.round(entry.currentStreak || 0))),
        weekKey: entry.weekKey,
        monthKey: entry.monthKey,
        updatedAt: serverTimestamp(),
      });
      return totalPoints;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
    throw error;
  }
}
