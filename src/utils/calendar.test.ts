import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addMonths,
  applyRoutineToWeek,
  buildMonthGrid,
  buildWeekGrid,
  calculateProgress,
  countCompletedDaysInStreak,
  createInitialState,
  formatDateKey,
  formatShortHabitDate,
  formatTimerSeconds,
  formatWeekRangeHeading,
  getDayStatus,
  getMonthProgress,
  getWeekProgress,
  isWeekFullyCompleted,
  parseDateKey,
  sanitizeState,
} from './calendar';
import type { WorkoutEntry } from '../types/workout';

test('buildMonthGrid always produces full Monday-to-Sunday weeks', () => {
  const dec2026 = new Date(2026, 11, 20, 12, 0, 0);
  const cells = buildMonthGrid(dec2026, '2026-12-20');
  assert.equal(cells.length % 7, 0);
  assert.equal(cells[0].weekdayIndex, 0); // Monday
  assert.equal(cells[cells.length - 1].weekdayIndex, 6); // Sunday
  assert.equal(cells.filter((c) => c.isCurrentMonth).length, 31);
  assert.equal(cells.filter((c) => c.isToday).length, 1);
  assert.equal(cells.find((c) => c.isToday)?.dateKey, '2026-12-20');
});

test('applyRoutineToWeek creates all 7 sample days with 5 workouts and 2 rest days', () => {
  const anchor = parseDateKey('2026-12-20'); // Sunday
  const entries = applyRoutineToWeek([], anchor, 'replace');
  assert.equal(entries.length, 7);

  const monday = entries.find((e) => e.date === '2026-12-14');
  assert.equal(monday?.title, 'Chest + Triceps');
  assert.equal(monday?.isRestDay, false);
  assert.equal(monday?.exercises.length, 4);

  const thursday = entries.find((e) => e.date === '2026-12-17');
  assert.equal(thursday?.title, 'Rest');
  assert.equal(thursday?.isRestDay, true);

  const saturday = entries.find((e) => e.date === '2026-12-19');
  assert.equal(saturday?.title, 'Full body');
  assert.equal(saturday?.exercises.length, 5);

  const sunday = entries.find((e) => e.date === '2026-12-20');
  assert.equal(sunday?.title, 'Rest');
  assert.equal(sunday?.isRestDay, true);
});

test('applyRoutineToWeek merge mode preserves customized days', () => {
  const anchor = parseDateKey('2026-12-14');
  const customMonday: WorkoutEntry = {
    id: 'custom_1',
    date: '2026-12-14',
    title: 'Custom Sprint Session',
    exercises: [{ id: 'ex1', name: 'Sprints', setsReps: '6×30 sec' }],
    notes: 'Outdoor track',
    completed: true,
    isRestDay: false,
    createdAt: '2026-12-14T08:00:00Z',
    updatedAt: '2026-12-14T08:00:00Z',
  };
  const merged = applyRoutineToWeek([customMonday], anchor, 'merge');
  assert.equal(merged.length, 7);
  assert.equal(merged.find((e) => e.date === '2026-12-14')?.title, 'Custom Sprint Session');
  assert.equal(merged.find((e) => e.date === '2026-12-15')?.title, 'Back + Biceps');
});

test('progress and full-week completion count training workouts accurately', () => {
  const anchor = parseDateKey('2026-12-14');
  const seeded = applyRoutineToWeek([], anchor, 'replace');

  assert.equal(getWeekProgress(seeded, anchor).total, 5);
  assert.equal(getWeekProgress(seeded, anchor).completed, 0);
  assert.equal(getWeekProgress(seeded, anchor).restTotal, 2);
  assert.equal(isWeekFullyCompleted(seeded, anchor), false);

  const threeDone = seeded.map((e, i) => (i < 3 ? { ...e, completed: true } : e));
  assert.equal(getWeekProgress(threeDone, anchor).percentage, 60);
  assert.equal(isWeekFullyCompleted(threeDone, anchor), false);

  const allWorkoutsDone = seeded.map((e) => (!e.isRestDay ? { ...e, completed: true } : e));
  assert.equal(getWeekProgress(allWorkoutsDone, anchor).percentage, 100);
  assert.equal(isWeekFullyCompleted(allWorkoutsDone, anchor), true);
  assert.equal(getMonthProgress(allWorkoutsDone, anchor).completed, 5);
});

test('getDayStatus handles empty, rest, planned, and completed states', () => {
  assert.equal(getDayStatus([]), 'empty');
  assert.equal(
    getDayStatus([
      {
        id: 'r1',
        date: '2026-12-17',
        title: 'Rest',
        exercises: [],
        notes: '',
        completed: false,
        isRestDay: true,
        createdAt: '',
        updatedAt: '',
      },
    ]),
    'rest',
  );
  assert.equal(
    getDayStatus([
      {
        id: 'w1',
        date: '2026-12-14',
        title: 'Chest',
        exercises: [],
        notes: '',
        completed: false,
        createdAt: '',
        updatedAt: '',
      },
    ]),
    'planned',
  );
  assert.equal(
    getDayStatus([
      {
        id: 'w2',
        date: '2026-12-14',
        title: 'Chest',
        exercises: [],
        notes: '',
        completed: true,
        createdAt: '',
        updatedAt: '',
      },
    ]),
    'completed',
  );
});

test('countCompletedDaysInStreak bridges scheduled rest days including today', () => {
  const entries: WorkoutEntry[] = [
    { id: '1', date: '2026-12-16', title: 'Legs', exercises: [], notes: '', completed: true, isRestDay: false, createdAt: '', updatedAt: '' },
    { id: '2', date: '2026-12-17', title: 'Rest', exercises: [], notes: '', completed: false, isRestDay: true, createdAt: '', updatedAt: '' },
    { id: '3', date: '2026-12-18', title: 'Upper', exercises: [], notes: '', completed: true, isRestDay: false, createdAt: '', updatedAt: '' },
    { id: '4', date: '2026-12-19', title: 'Full body', exercises: [], notes: '', completed: true, isRestDay: false, createdAt: '', updatedAt: '' },
    { id: '5', date: '2026-12-20', title: 'Rest', exercises: [], notes: '', completed: false, isRestDay: true, createdAt: '', updatedAt: '' },
  ];
  assert.equal(countCompletedDaysInStreak(entries, '2026-12-18'), 2);
  assert.equal(countCompletedDaysInStreak(entries, '2026-12-20'), 3);
});

test('sanitizeState drops malformed records and clamps lengths', () => {
  const dirty = {
    entries: [
      { id: 'ok', date: '2026-12-20', title: 'Valid Workout', exercises: [{ name: 'Push-ups', setsReps: '3×12' }], notes: 'n', completed: true },
      { id: 'bad-date', date: 'not-a-date', title: 'Invalid' },
      { id: 'no-title', date: '2026-12-21', title: '   ' },
      null,
    ],
    habitsByDate: { '2026-12-20': ['water', 123], bad: ['sleep'] },
    celebratedWeeks: ['2026-12-14', 'bad'],
  };
  const clean = sanitizeState(dirty);
  assert.ok(clean);
  assert.equal(clean.entries.length, 1);
  assert.equal(clean.habitsByDate['2026-12-20']?.length, 1);
  assert.equal(clean.celebratedWeeks.length, 1);
  assert.equal(clean.celebratedWeeks[0], '2026-12-14');
});

test('date helpers format keys, months, and timer durations reliably', () => {
  assert.equal(formatDateKey(addMonths(new Date(2026, 11, 20, 12, 0, 0), 1)), '2027-01-01');
  assert.equal(buildWeekGrid(parseDateKey('2026-12-20')).length, 7);
  assert.equal(formatTimerSeconds(90), '1:30');
  assert.equal(formatTimerSeconds(60), '1:00');
  assert.equal(formatTimerSeconds(5), '0:05');
  assert.equal(calculateProgress([]).percentage, 0);
  assert.equal(formatWeekRangeHeading(parseDateKey('2026-12-20')), 'Dec 14 – 20, 2026');
  assert.equal(formatWeekRangeHeading(parseDateKey('2026-12-02')), 'Nov 30 – Dec 6, 2026');
  assert.equal(formatWeekRangeHeading(parseDateKey('2026-12-31')), 'Dec 28, 2026 – Jan 3, 2027');
});

test('createInitialState starts blank with no pre-loaded entries or routines', () => {
  const initial = createInitialState();
  assert.equal(initial.entries.length, 0);
  assert.equal(initial.customRoutines.length, 0);
  assert.equal(initial.seededInitialWeek, false);
});

test('sanitizeState accepts pro fitness level and exercise levels', () => {
  const clean = sanitizeState({
    entries: [
      {
        id: 'w1',
        date: '2026-12-20',
        title: 'Push',
        exercises: [
          { id: 'e1', name: 'Push-ups', setsReps: '4×15', level: 'pro' },
          { id: 'e2', name: 'Plank', setsReps: '3×45 sec', level: 'invalid' },
        ],
        notes: '',
        completed: false,
      },
    ],
    profile: {
      name: 'Alex',
      goal: 'strength',
      fitnessLevel: 'pro',
      daysPerWeek: 5,
      onboardingCompleted: true,
      defaultTimerSeconds: 90,
    },
  });
  assert.ok(clean);
  assert.equal(clean.profile?.fitnessLevel, 'pro');
  assert.equal(clean.entries[0]?.exercises[0]?.level, 'pro');
  assert.equal(clean.entries[0]?.exercises[1]?.level, undefined);
});

test('formatShortHabitDate labels Today, Tomorrow, Yesterday, and calendar dates', () => {
  assert.equal(formatShortHabitDate('2026-12-20', '2026-12-20'), 'Today');
  assert.equal(formatShortHabitDate('2026-12-21', '2026-12-20'), 'Tomorrow');
  assert.equal(formatShortHabitDate('2026-12-19', '2026-12-20'), 'Yesterday');
  assert.equal(formatShortHabitDate('2026-12-23', '2026-12-20'), 'Wed, Dec 23');
});
