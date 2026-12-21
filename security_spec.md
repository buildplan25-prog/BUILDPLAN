# BuildMode Firestore Security Specification

## 1. Data Invariants
1. Every document lives strictly under `/users/{userId}` and can only be read, created, updated, or deleted by the authenticated owner whose `request.auth.uid == userId` (with `request.auth.token.email_verified == true` for writes).
2. No user can list `/users` or read another user's profile, body metrics, workouts, habits, or uploaded routines.
3. All document IDs (`userId`, `workoutId`, `dateKey`, `routineId`) must match `^[a-zA-Z0-9_\-]+$` (or `^\d{4}-\d{2}-\d{2}$` for `dateKey`) with bounded lengths.
4. `userId` and `createdAt` are immutable after creation; `createdAt` and `updatedAt` must equal `request.time`.
5. Every write validates complete allowed/required keys and enforces strict type + size bounds (`exercises.size() <= 30`, `completedIds.size() <= 20`, `days.size() <= 7`).
6. No client-supplied extra or privilege fields (`role`, `isAdmin`, `isVerified`) are accepted.

## 2. Dirty Dozen Attack Payloads (All Must Return `PERMISSION_DENIED`)
1. **Cross-user profile read**: User B calls `get(/users/userA)`.
2. **Cross-user workout write**: User B calls `set(/users/userA/workouts/wo1, { userId: "userA", ... })`.
3. **UID spoofing on create**: User A calls `set(/users/userA/workouts/wo1, { userId: "userB", ... })`.
4. **Shadow/ghost field injection**: User A sends `isAdmin: true` or `isVerified: true` inside `/users/userA`.
5. **Unverified email write**: User A with `email_verified: false` calls `set(/users/userA, ...)`.
6. **Immutable `userId` mutation**: User A updates `/users/userA/workouts/wo1` changing `userId` to `"userB"`.
7. **Fake client timestamp**: User A sends `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time`.
8. **Oversized string DoS**: User A sets workout `title` to 500 characters (> 100 max) or `notes` to 2000 characters (> 500 max).
9. **Oversized exercise list DoS**: User A sends 31 exercises in a workout (> 30 max).
10. **Path ID poisoning**: User A writes `/users/userA/workouts/bad$id!with*symbols`.
11. **Out-of-range timer/age values**: User A sets `defaultTimerSeconds: 99999` or `age: 5` on `/users/userA`.
12. **Blanket collection listing**: User B tries `list(/users)` or `list(/users/userA/workouts)`.
