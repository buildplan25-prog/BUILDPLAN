import { collection, doc, getDoc, getDocs, runTransaction, serverTimestamp } from 'firebase/firestore';
import { db } from './config';
import type { ChallengeDifficulty, RankAchievementRecord, RankTierId, WeeklyChallengePlan } from '../types/workout';

const validDate = /^\d{4}-\d{2}-\d{2}$/;
const validDifficulty = (value: unknown): value is ChallengeDifficulty =>
  value === 'easy' || value === 'standard' || value === 'pro';

export async function loadChallengeWeeks(uid: string) {
  const snap = await getDocs(collection(db, 'users', uid, 'challengeWeeks'));
  const records: Record<string, string[]> = {};
  const plans: Record<string, WeeklyChallengePlan> = {};
  for (const item of snap.docs) {
    const data = item.data();
    if (!validDate.test(item.id)) continue;
    if (Array.isArray(data.completedIds)) {
      records[item.id] = [...new Set(data.completedIds.filter((id): id is string => typeof id === 'string' && id.length <= 40))];
    }
    if (validDifficulty(data.difficulty) && Number.isInteger(data.rotation) && data.rotation >= 0 && data.rotation < 3) {
      plans[item.id] = { difficulty: data.difficulty, rotation: data.rotation };
    }
  }
  return { records, plans };
}

export async function saveChallengeWeek(uid: string, week: string, ids: string[], plan: WeeklyChallengePlan) {
  const ref = doc(db, 'users', uid, 'challengeWeeks', week);
  return runTransaction(db, async (tx) => {
    const data = (await tx.get(ref)).data();
    const existing: string[] = Array.isArray(data?.completedIds) ? data.completedIds : [];
    const completedIds = [...new Set([...existing, ...ids])];
    const savedPlan = validDifficulty(data?.difficulty) && Number.isInteger(data?.rotation)
      ? { difficulty: data.difficulty as ChallengeDifficulty, rotation: Number(data.rotation) } : plan;
    tx.set(ref, { userId: uid, completedIds, ...savedPlan, updatedAt: serverTimestamp() });
    return { completedIds, plan: savedPlan };
  });
}

export async function loadChallengeProfile(uid: string) {
  const data = (await getDoc(doc(db, 'users', uid, 'challengeSettings', 'progress'))).data();
  return {
    unlockedRanks: (Array.isArray(data?.unlockedRanks) ? data.unlockedRanks : []) as RankTierId[],
    achievementHistory: (Array.isArray(data?.achievementHistory) ? data.achievementHistory : []) as RankAchievementRecord[],
    difficulty: validDifficulty(data?.difficulty) ? data.difficulty : undefined,
  };
}

export async function saveChallengeProfile(uid: string, ranks: RankTierId[], history: RankAchievementRecord[], difficulty: ChallengeDifficulty) {
  const ref = doc(db, 'users', uid, 'challengeSettings', 'progress');
  return runTransaction(db, async (tx) => {
    const data = (await tx.get(ref)).data();
    const unlockedRanks = [...new Set<RankTierId>([...(data?.unlockedRanks ?? []), ...ranks])];
    const byRank = new Map<RankTierId, RankAchievementRecord>();
    for (const item of [...(data?.achievementHistory ?? []), ...history]) {
      if (item && !byRank.has(item.rankId)) byRank.set(item.rankId, item);
    }
    const achievementHistory = [...byRank.values()];
    tx.set(ref, { userId: uid, unlockedRanks, achievementHistory, difficulty, updatedAt: serverTimestamp() });
    return { unlockedRanks, achievementHistory };
  });
}
