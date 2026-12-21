import type { HabitTip, RoutineDayTemplate } from '../types/workout';

export const WEEKLY_ROUTINE_TEMPLATE: RoutineDayTemplate[] = [
  {
    weekdayIndex: 0,
    dayName: 'Monday',
    title: 'Chest + Triceps',
    isRestDay: false,
    exercises: [
      { name: 'Push-ups', setsReps: '3×12' },
      { name: 'Incline push-ups', setsReps: '3×10' },
      { name: 'Diamond push-ups', setsReps: '2×8' },
      { name: 'Plank', setsReps: '2×30 sec' },
    ],
    notes: 'Control the lowering phase and keep your core tight on every push-up.',
  },
  {
    weekdayIndex: 1,
    dayName: 'Tuesday',
    title: 'Back + Biceps',
    isRestDay: false,
    exercises: [
      { name: 'Backpack rows', setsReps: '3×12' },
      { name: 'Backpack curls', setsReps: '3×12' },
      { name: 'Reverse snow angels', setsReps: '2×12' },
      { name: 'Bird dogs', setsReps: '2×10' },
    ],
    notes: 'Adjust backpack weight with books so the final reps feel challenging.',
  },
  {
    weekdayIndex: 2,
    dayName: 'Wednesday',
    title: 'Legs + Abs',
    isRestDay: false,
    exercises: [
      { name: 'Squats', setsReps: '3×15' },
      { name: 'Reverse lunges', setsReps: '3×10 per leg' },
      { name: 'Glute bridges', setsReps: '3×15' },
      { name: 'Sit-ups', setsReps: '2×10' },
      { name: 'Plank', setsReps: '2×30 sec' },
    ],
    notes: 'Drive through your heels on squats and glute bridges.',
  },
  {
    weekdayIndex: 3,
    dayName: 'Thursday',
    title: 'Rest',
    isRestDay: true,
    exercises: [
      { name: 'Light walk', setsReps: '20–30 min' },
      { name: 'Full-body stretching', setsReps: '10 min' },
    ],
    notes: 'Light walk and stretching to aid recovery and reduce stiffness.',
  },
  {
    weekdayIndex: 4,
    dayName: 'Friday',
    title: 'Upper body',
    isRestDay: false,
    exercises: [
      { name: 'Push-ups', setsReps: '3×12' },
      { name: 'Backpack rows', setsReps: '3×12' },
      { name: 'Backpack curls', setsReps: '2×12' },
      { name: 'Incline push-ups', setsReps: '2×10' },
    ],
    notes: 'Keep resting between 60 and 90 seconds between sets.',
  },
  {
    weekdayIndex: 5,
    dayName: 'Saturday',
    title: 'Full body',
    isRestDay: false,
    exercises: [
      { name: 'Squats', setsReps: '3×12' },
      { name: 'Push-ups', setsReps: '3×10' },
      { name: 'Backpack rows', setsReps: '3×12' },
      { name: 'Glute bridges', setsReps: '2×15' },
      { name: 'Plank', setsReps: '2×30 sec' },
    ],
    notes: 'Finish the week strong with clean, consistent form.',
  },
  {
    weekdayIndex: 6,
    dayName: 'Sunday',
    title: 'Rest',
    isRestDay: true,
    exercises: [],
    notes: 'Full recovery day. Prepare for Monday.',
  },
];

export const DAILY_HABITS: HabitTip[] = [
  {
    id: 'water',
    label: 'Drink water',
    detail: 'Stay hydrated before, during, and after every session.',
  },
  {
    id: 'sleep',
    label: 'Sleep 8–10 hours',
    detail: 'Deep sleep is where muscles rebuild and energy resets.',
  },
  {
    id: 'warmup',
    label: 'Warm up',
    detail: 'Spend 5 minutes mobilizing joints before your first set.',
  },
  {
    id: 'recovery',
    label: 'Take recovery days',
    detail: 'Light movement and rest prevent burnout and injury.',
  },
];

export const WEEKDAY_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;
