import { useCallback, useEffect, useState } from 'react';
import { loadOwnLeaderboardProgress } from '../firebase/dataService';
import { advancePointCheckpoint, getSavedPeriodPoints, readPointCheckpoint, writePointCheckpoint, type PointCheckpoint } from '../utils/savedPoints';

interface Options {
  authReady: boolean;
  uid: string | null;
  cloudEnabled: boolean;
  online: boolean;
  cloudLoadedUid: string | null;
  events: Record<string, number>;
  weekKey: string;
  monthKey: string;
}

export function useSavedPoints({ authReady, uid, cloudEnabled, online, cloudLoadedUid, events, weekKey, monthKey }: Options) {
  const key = 'buildplan.points.v2:' + (uid || 'guest');
  const [snapshot, setSnapshot] = useState<{ key: string; value: PointCheckpoint | null } | null>(null);
  const [remote, setRemote] = useState<{ uid: string; total: number; weekly: number; monthly: number; weekKey: string; monthKey: string } | null>(null);
  const [retry, setRetry] = useState(0);
  const [localSaveFailed, setLocalSaveFailed] = useState(false);
  const [remoteError, setRemoteError] = useState(false);

  useEffect(() => {
    if (authReady) setSnapshot({ key, value: readPointCheckpoint(key) });
  }, [authReady, key]);

  useEffect(() => {
    if (!uid || !cloudEnabled || !online) {
      setRemoteError(false);
      return;
    }
    let cancelled = false;
    let timer: number | undefined;
    void loadOwnLeaderboardProgress(uid).then((progress) => {
      if (!cancelled) {
        setRemote({ uid, ...progress });
        setRemoteError(false);
      }
    }).catch(() => {
      if (!cancelled) {
        setRemoteError(true);
        timer = window.setTimeout(() => setRetry((n) => n + 1), 30000);
      }
    });
    return () => {
      cancelled = true;
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [uid, cloudEnabled, online, retry]);

  useEffect(() => {
    if (!authReady || snapshot?.key !== key) return;
    // Wait for the account's existing progress before initializing a new device.
    if (!snapshot.value && uid && cloudEnabled && online && (remote?.uid !== uid || cloudLoadedUid !== uid)) return;
    const disk = readPointCheckpoint(key);
    const current = snapshot.value;
    const base = disk && current
      ? { total: Math.max(disk.total, current.total), seen: [...new Set([...disk.seen, ...current.seen])] }
      : disk || current;
    const restored = remote?.uid === uid ? remote.total : 0;
    const next = advancePointCheckpoint(base, events, restored);
    const unchanged = current?.total === next.total && current.seen.length === next.seen.length &&
      current.seen.every((id) => next.seen.includes(id));
    setLocalSaveFailed(!writePointCheckpoint(key, next));
    if (!unchanged) setSnapshot({ key, value: next });
  }, [authReady, key, snapshot, events, remote, uid, cloudEnabled, online, cloudLoadedUid]);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === key) setSnapshot({ key, value: readPointCheckpoint(key) });
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [key]);

  useEffect(() => {
    if (!localSaveFailed) return;
    const timer = window.setTimeout(() => setRetry((n) => n + 1), 30000);
    return () => window.clearTimeout(timer);
  }, [localSaveFailed, retry]);

  const acceptRemoteTotal = useCallback((total: number) => {
    if (uid) setRemote((previous) => ({
      ...(previous?.uid === uid ? previous : { weekly: 0, monthly: 0, weekKey: '', monthKey: '' }),
      uid, total: Math.max(previous?.uid === uid ? previous.total : 0, total),
    }));
  }, [uid]);

  const value = snapshot?.key === key ? snapshot.value : null;
  const preview = advancePointCheckpoint(value, events, remote?.uid === uid ? remote.total : 0);
  const allSeen = Boolean(value && Object.keys(events).every((id) => value.seen.includes(id)));
  const canPublish = Boolean(uid && cloudEnabled && online && cloudLoadedUid === uid &&
    remote?.uid === uid && allSeen);
  const periods = getSavedPeriodPoints(preview.seen, weekKey, monthKey);
  const cloud = remote?.uid === uid ? remote : null;
  return {
    total: preview.total,
    weekly: Math.max(periods.weekly, cloud?.weekKey === weekKey ? cloud.weekly : 0),
    monthly: Math.max(periods.monthly, cloud?.monthKey === monthKey ? cloud.monthly : 0),
    canPublish, acceptRemoteTotal, localSaveFailed, remoteError,
  };
}
