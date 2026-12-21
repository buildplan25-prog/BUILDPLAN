import type { FitnessLevel } from '../types/workout';

export interface LevelOption {
  id: FitnessLevel;
  label: string;
  hint: string;
}

export const FITNESS_LEVEL_OPTIONS: LevelOption[] = [
  { id: 'beginner', label: 'Beginner', hint: 'Lower volume, focus on form' },
  { id: 'intermediate', label: 'Intermediate', hint: 'Steady progressive overload' },
  { id: 'advanced', label: 'Advanced', hint: 'Higher volume & intensity' },
  { id: 'pro', label: 'Pro', hint: 'Heavy sets & peak conditioning' },
];

export type ExerciseEquipment =
  | 'Bodyweight'
  | 'Dumbbell'
  | 'Barbell'
  | 'Cable'
  | 'Machine'
  | 'Kettlebell'
  | 'Band'
  | 'Cardio'
  | 'Other';

export const EQUIPMENT_FILTERS: Array<'All' | ExerciseEquipment> = [
  'All',
  'Bodyweight',
  'Dumbbell',
  'Barbell',
  'Cable',
  'Machine',
  'Kettlebell',
  'Band',
  'Cardio',
];

export const SETS_REPS_PRESETS: string[] = [
  '2×8',
  '2×10',
  '2×12',
  '2×15',
  '3×6',
  '3×8',
  '3×10',
  '3×12',
  '3×15',
  '4×6',
  '4×8',
  '4×10',
  '4×12',
  '4×15',
  '5×5',
  '5×10',
  '2×30 sec',
  '3×30 sec',
  '3×45 sec',
  '3×60 sec',
  '10 min',
  '20 min',
  '20–30 min',
  '30–45 min',
];

export const DEFAULT_SETS_REPS_BY_LEVEL: Record<FitnessLevel, string> = {
  beginner: '2×10',
  intermediate: '3×12',
  advanced: '4×10',
  pro: '4×12',
};

export interface ExerciseCatalogItem {
  name: string;
  equipment: ExerciseEquipment;
  defaults: Record<FitnessLevel, string>;
}

export interface ExerciseCatalogGroup {
  id: string;
  category: string;
  items: ExerciseCatalogItem[];
}

export interface FlattenedExercise extends ExerciseCatalogItem {
  categoryId: string;
  category: string;
}

const std = (b: string, i: string, a: string, p: string): Record<FitnessLevel, string> => ({
  beginner: b,
  intermediate: i,
  advanced: a,
  pro: p,
});

export const EXERCISE_CATALOG: ExerciseCatalogGroup[] = [
  {
    id: 'chest',
    category: 'Chest',
    items: [
      { name: 'Push-ups', equipment: 'Bodyweight', defaults: std('2×8', '3×12', '4×15', '5×20') },
      { name: 'Incline push-ups', equipment: 'Bodyweight', defaults: std('2×10', '3×12', '4×15', '4×20') },
      { name: 'Decline push-ups', equipment: 'Bodyweight', defaults: std('2×8', '3×10', '4×12', '4×15') },
      { name: 'Wide push-ups', equipment: 'Bodyweight', defaults: std('2×8', '3×12', '4×15', '5×15') },
      { name: 'Knee push-ups', equipment: 'Bodyweight', defaults: std('2×10', '3×12', '3×15', '4×15') },
      { name: 'Archer push-ups', equipment: 'Bodyweight', defaults: std('2×6', '3×8', '3×10', '4×12') },
      { name: 'Barbell bench press', equipment: 'Barbell', defaults: std('3×8', '3×10', '4×8', '5×5') },
      { name: 'Incline barbell bench press', equipment: 'Barbell', defaults: std('3×8', '3×10', '4×8', '4×6') },
      { name: 'Decline barbell bench press', equipment: 'Barbell', defaults: std('3×8', '3×10', '4×8', '4×8') },
      { name: 'Dumbbell bench press', equipment: 'Dumbbell', defaults: std('3×8', '3×10', '4×10', '4×12') },
      { name: 'Incline dumbbell press', equipment: 'Dumbbell', defaults: std('3×8', '3×10', '4×10', '4×12') },
      { name: 'Dumbbell chest flyes', equipment: 'Dumbbell', defaults: std('2×12', '3×12', '4×12', '4×15') },
      { name: 'Incline dumbbell flyes', equipment: 'Dumbbell', defaults: std('2×12', '3×12', '4×12', '4×15') },
      { name: 'Dumbbell pullover', equipment: 'Dumbbell', defaults: std('2×10', '3×12', '3×15', '4×15') },
      { name: 'Cable chest flyes', equipment: 'Cable', defaults: std('2×12', '3×12', '4×15', '4×15') },
      { name: 'Low-to-high cable flyes', equipment: 'Cable', defaults: std('2×12', '3×12', '3×15', '4×15') },
      { name: 'Chest press machine', equipment: 'Machine', defaults: std('3×10', '3×12', '4×10', '4×12') },
      { name: 'Pec deck flyes', equipment: 'Machine', defaults: std('2×12', '3×12', '4×15', '4×15') },
      { name: 'Chest dips', equipment: 'Bodyweight', defaults: std('2×6', '3×8', '4×12', '4×15') },
    ],
  },
  {
    id: 'back',
    category: 'Back',
    items: [
      { name: 'Pull-ups', equipment: 'Bodyweight', defaults: std('2×5', '3×8', '4×10', '5×12') },
      { name: 'Chin-ups', equipment: 'Bodyweight', defaults: std('2×5', '3×8', '4×10', '5×12') },
      { name: 'Inverted rows', equipment: 'Bodyweight', defaults: std('2×8', '3×10', '4×12', '4×15') },
      { name: 'Assisted pull-ups', equipment: 'Machine', defaults: std('3×8', '3×10', '4×12', '4×12') },
      { name: 'Backpack rows', equipment: 'Other', defaults: std('2×10', '3×12', '4×12', '4×15') },
      { name: 'Bent-over barbell rows', equipment: 'Barbell', defaults: std('3×8', '3×10', '4×8', '5×6') },
      { name: 'Pendlay rows', equipment: 'Barbell', defaults: std('3×6', '3×8', '4×6', '5×5') },
      { name: 'Dumbbell rows', equipment: 'Dumbbell', defaults: std('3×10', '3×12', '4×10', '4×12') },
      { name: 'Single-arm dumbbell rows', equipment: 'Dumbbell', defaults: std('3×10', '3×12', '4×12', '4×12') },
      { name: 'Chest-supported dumbbell rows', equipment: 'Dumbbell', defaults: std('3×10', '3×12', '4×12', '4×15') },
      { name: 'Lat pulldowns', equipment: 'Cable', defaults: std('3×10', '3×12', '4×10', '4×12') },
      { name: 'Close-grip lat pulldowns', equipment: 'Cable', defaults: std('3×10', '3×12', '4×12', '4×12') },
      { name: 'Seated cable rows', equipment: 'Cable', defaults: std('3×10', '3×12', '4×12', '4×15') },
      { name: 'Straight-arm pulldowns', equipment: 'Cable', defaults: std('2×12', '3×12', '3×15', '4×15') },
      { name: 'Face pulls', equipment: 'Cable', defaults: std('2×12', '3×15', '4×15', '4×20') },
      { name: 'T-bar rows', equipment: 'Machine', defaults: std('3×8', '3×10', '4×10', '4×12') },
      { name: 'Cable pullovers', equipment: 'Cable', defaults: std('2×12', '3×12', '3×15', '4×15') },
      { name: 'Back extensions', equipment: 'Bodyweight', defaults: std('2×10', '3×12', '3×15', '4×15') },
      { name: 'Reverse snow angels', equipment: 'Bodyweight', defaults: std('2×10', '2×12', '3×15', '4×15') },
      { name: 'Superman holds', equipment: 'Bodyweight', defaults: std('2×30 sec', '3×30 sec', '3×45 sec', '4×45 sec') },
      { name: 'Good mornings', equipment: 'Barbell', defaults: std('2×10', '3×10', '3×12', '4×12') },
      { name: 'Resistance band rows', equipment: 'Band', defaults: std('2×12', '3×15', '4×15', '4×20') },
    ],
  },
  {
    id: 'shoulders',
    category: 'Shoulders',
    items: [
      { name: 'Pike push-ups', equipment: 'Bodyweight', defaults: std('2×6', '3×8', '3×12', '4×12') },
      { name: 'Handstand push-ups', equipment: 'Bodyweight', defaults: std('2×4', '3×6', '4×8', '5×10') },
      { name: 'Barbell overhead press', equipment: 'Barbell', defaults: std('3×8', '3×10', '4×8', '5×5') },
      { name: 'Push press', equipment: 'Barbell', defaults: std('3×6', '3×8', '4×6', '5×5') },
      { name: 'Dumbbell shoulder press', equipment: 'Dumbbell', defaults: std('3×8', '3×10', '4×10', '4×12') },
      { name: 'Arnold press', equipment: 'Dumbbell', defaults: std('2×10', '3×10', '4×10', '4×12') },
      { name: 'Lateral raises', equipment: 'Dumbbell', defaults: std('2×12', '3×12', '4×15', '4×20') },
      { name: 'Front raises', equipment: 'Dumbbell', defaults: std('2×10', '3×12', '3×15', '4×15') },
      { name: 'Rear delt flyes', equipment: 'Dumbbell', defaults: std('2×12', '3×15', '4×15', '4×20') },
      { name: 'Cable lateral raises', equipment: 'Cable', defaults: std('2×12', '3×15', '4×15', '4×15') },
      { name: 'Machine shoulder press', equipment: 'Machine', defaults: std('3×10', '3×12', '4×10', '4×12') },
      { name: 'Reverse pec deck', equipment: 'Machine', defaults: std('2×12', '3×15', '4×15', '4×15') },
      { name: 'Upright rows', equipment: 'Barbell', defaults: std('2×10', '3×12', '3×12', '4×12') },
      { name: 'Barbell shrugs', equipment: 'Barbell', defaults: std('3×10', '3×12', '4×12', '4×15') },
      { name: 'Dumbbell shrugs', equipment: 'Dumbbell', defaults: std('3×12', '3×15', '4×15', '4×20') },
      { name: 'Band pull-aparts', equipment: 'Band', defaults: std('2×15', '3×15', '4×20', '4×25') },
      { name: 'Kettlebell clean & press', equipment: 'Kettlebell', defaults: std('2×8', '3×10', '4×10', '4×12') },
    ],
  },
  {
    id: 'biceps',
    category: 'Biceps & Forearms',
    items: [
      { name: 'Backpack curls', equipment: 'Other', defaults: std('2×10', '3×12', '4×12', '4×15') },
      { name: 'Dumbbell bicep curls', equipment: 'Dumbbell', defaults: std('2×10', '3×12', '4×12', '4×15') },
      { name: 'Hammer curls', equipment: 'Dumbbell', defaults: std('2×10', '3×12', '4×12', '4×15') },
      { name: 'Incline dumbbell curls', equipment: 'Dumbbell', defaults: std('2×10', '3×12', '3×12', '4×12') },
      { name: 'Concentration curls', equipment: 'Dumbbell', defaults: std('2×10', '3×12', '3×12', '4×15') },
      { name: 'Zottman curls', equipment: 'Dumbbell', defaults: std('2×10', '3×10', '3×12', '4×12') },
      { name: 'Barbell curls', equipment: 'Barbell', defaults: std('3×8', '3×10', '4×10', '4×12') },
      { name: 'EZ-bar curls', equipment: 'Barbell', defaults: std('3×10', '3×12', '4×10', '4×12') },
      { name: 'Preacher curls', equipment: 'Machine', defaults: std('2×10', '3×12', '4×12', '4×12') },
      { name: 'Cable bicep curls', equipment: 'Cable', defaults: std('2×12', '3×12', '4×15', '4×15') },
      { name: 'Reverse curls', equipment: 'Barbell', defaults: std('2×10', '3×12', '3×15', '4×15') },
      { name: 'Wrist curls', equipment: 'Dumbbell', defaults: std('2×12', '3×15', '3×20', '4×20') },
      { name: 'Farmer carries', equipment: 'Dumbbell', defaults: std('2×30 sec', '3×45 sec', '4×45 sec', '4×60 sec') },
    ],
  },
  {
    id: 'triceps',
    category: 'Triceps',
    items: [
      { name: 'Diamond push-ups', equipment: 'Bodyweight', defaults: std('2×6', '3×8', '3×12', '4×15') },
      { name: 'Bench dips', equipment: 'Bodyweight', defaults: std('2×8', '3×10', '4×12', '4×15') },
      { name: 'Tricep dips', equipment: 'Bodyweight', defaults: std('2×6', '3×10', '4×12', '4×15') },
      { name: 'Close-grip bench press', equipment: 'Barbell', defaults: std('3×8', '3×10', '4×8', '4×10') },
      { name: 'Skull crushers', equipment: 'Barbell', defaults: std('2×10', '3×10', '4×10', '4×12') },
      { name: 'Overhead tricep extensions', equipment: 'Dumbbell', defaults: std('2×10', '3×12', '4×12', '4×15') },
      { name: 'Tricep kickbacks', equipment: 'Dumbbell', defaults: std('2×12', '3×12', '3×15', '4×15') },
      { name: 'Cable tricep pushdowns', equipment: 'Cable', defaults: std('2×12', '3×12', '4×15', '4×15') },
      { name: 'Rope pushdowns', equipment: 'Cable', defaults: std('2×12', '3×12', '4×15', '4×15') },
      { name: 'Overhead cable extensions', equipment: 'Cable', defaults: std('2×12', '3×12', '4×12', '4×15') },
    ],
  },
  {
    id: 'legs',
    category: 'Legs',
    items: [
      { name: 'Bodyweight squats', equipment: 'Bodyweight', defaults: std('2×12', '3×15', '4×15', '5×20') },
      { name: 'Jump squats', equipment: 'Bodyweight', defaults: std('2×8', '3×10', '4×12', '4×15') },
      { name: 'Reverse lunges', equipment: 'Bodyweight', defaults: std('2×8', '3×10', '4×12', '4×15') },
      { name: 'Walking lunges', equipment: 'Dumbbell', defaults: std('2×10', '3×12', '4×12', '4×16') },
      { name: 'Side lunges', equipment: 'Bodyweight', defaults: std('2×8', '3×10', '3×12', '4×12') },
      { name: 'Step-ups', equipment: 'Dumbbell', defaults: std('2×10', '3×10', '3×12', '4×12') },
      { name: 'Wall sit', equipment: 'Bodyweight', defaults: std('2×30 sec', '3×45 sec', '3×60 sec', '4×60 sec') },
      { name: 'Barbell back squats', equipment: 'Barbell', defaults: std('3×8', '3×10', '4×8', '5×5') },
      { name: 'Front squats', equipment: 'Barbell', defaults: std('3×8', '3×8', '4×6', '5×5') },
      { name: 'Goblet squats', equipment: 'Kettlebell', defaults: std('3×10', '3×12', '4×12', '4×15') },
      { name: 'Bulgarian split squats', equipment: 'Dumbbell', defaults: std('2×8', '3×10', '3×12', '4×12') },
      { name: 'Conventional deadlifts', equipment: 'Barbell', defaults: std('3×6', '3×8', '4×6', '5×5') },
      { name: 'Sumo deadlifts', equipment: 'Barbell', defaults: std('3×6', '3×8', '4×6', '5×5') },
      { name: 'Romanian deadlifts', equipment: 'Barbell', defaults: std('3×8', '3×10', '4×10', '4×12') },
      { name: 'Dumbbell Romanian deadlifts', equipment: 'Dumbbell', defaults: std('3×10', '3×12', '4×12', '4×15') },
      { name: 'Leg press', equipment: 'Machine', defaults: std('3×10', '3×12', '4×12', '4×15') },
      { name: 'Hack squats', equipment: 'Machine', defaults: std('3×8', '3×10', '4×10', '4×12') },
      { name: 'Leg extensions', equipment: 'Machine', defaults: std('2×12', '3×12', '4×15', '4×15') },
      { name: 'Seated leg curls', equipment: 'Machine', defaults: std('2×12', '3×12', '4×15', '4×15') },
      { name: 'Lying leg curls', equipment: 'Machine', defaults: std('2×12', '3×12', '4×12', '4×15') },
      { name: 'Standing calf raises', equipment: 'Bodyweight', defaults: std('2×15', '3×15', '4×20', '5×20') },
      { name: 'Seated calf raises', equipment: 'Machine', defaults: std('2×15', '3×15', '4×20', '4×25') },
    ],
  },
  {
    id: 'glutes',
    category: 'Glutes',
    items: [
      { name: 'Glute bridges', equipment: 'Bodyweight', defaults: std('2×12', '3×15', '4×15', '4×20') },
      { name: 'Single-leg glute bridges', equipment: 'Bodyweight', defaults: std('2×10', '3×12', '3×15', '4×15') },
      { name: 'Barbell hip thrusts', equipment: 'Barbell', defaults: std('3×10', '3×12', '4×10', '4×12') },
      { name: 'Dumbbell sumo squats', equipment: 'Dumbbell', defaults: std('3×10', '3×12', '4×12', '4×15') },
      { name: 'Curtsy lunges', equipment: 'Bodyweight', defaults: std('2×10', '3×10', '3×12', '4×12') },
      { name: 'Cable glute kickbacks', equipment: 'Cable', defaults: std('2×12', '3×15', '4×15', '4×15') },
      { name: 'Donkey kicks', equipment: 'Bodyweight', defaults: std('2×12', '3×15', '3×20', '4×20') },
      { name: 'Fire hydrants', equipment: 'Bodyweight', defaults: std('2×12', '3×15', '3×15', '4×20') },
      { name: 'Clamshells', equipment: 'Band', defaults: std('2×12', '3×15', '3×20', '4×20') },
      { name: 'Lateral band walks', equipment: 'Band', defaults: std('2×12', '3×15', '4×15', '4×20') },
      { name: 'Hip abduction machine', equipment: 'Machine', defaults: std('2×12', '3×15', '4×15', '4×20') },
    ],
  },
  {
    id: 'core',
    category: 'Core & Abs',
    items: [
      { name: 'Plank', equipment: 'Bodyweight', defaults: std('2×30 sec', '3×45 sec', '3×60 sec', '4×60 sec') },
      { name: 'Side plank', equipment: 'Bodyweight', defaults: std('2×30 sec', '3×30 sec', '3×45 sec', '4×45 sec') },
      { name: 'Sit-ups', equipment: 'Bodyweight', defaults: std('2×10', '3×12', '3×15', '4×20') },
      { name: 'Crunches', equipment: 'Bodyweight', defaults: std('2×12', '3×15', '4×20', '4×25') },
      { name: 'Bicycle crunches', equipment: 'Bodyweight', defaults: std('2×12', '3×15', '4×20', '4×20') },
      { name: 'Reverse crunches', equipment: 'Bodyweight', defaults: std('2×10', '3×12', '3×15', '4×15') },
      { name: 'Leg raises', equipment: 'Bodyweight', defaults: std('2×8', '3×12', '4×12', '4×15') },
      { name: 'Hanging leg raises', equipment: 'Bodyweight', defaults: std('2×6', '3×10', '4×12', '4×15') },
      { name: 'Russian twists', equipment: 'Bodyweight', defaults: std('2×12', '3×16', '4×20', '4×24') },
      { name: 'Mountain climbers', equipment: 'Bodyweight', defaults: std('2×30 sec', '3×30 sec', '3×45 sec', '4×45 sec') },
      { name: 'Dead bugs', equipment: 'Bodyweight', defaults: std('2×8', '3×10', '3×12', '4×12') },
      { name: 'Bird dogs', equipment: 'Bodyweight', defaults: std('2×8', '2×10', '3×12', '3×15') },
      { name: 'Hollow body hold', equipment: 'Bodyweight', defaults: std('2×20 sec', '3×30 sec', '3×45 sec', '4×45 sec') },
      { name: 'V-ups', equipment: 'Bodyweight', defaults: std('2×8', '3×10', '3×15', '4×15') },
      { name: 'Flutter kicks', equipment: 'Bodyweight', defaults: std('2×30 sec', '3×30 sec', '3×45 sec', '4×60 sec') },
      { name: 'Heel taps', equipment: 'Bodyweight', defaults: std('2×15', '3×20', '4×20', '4×25') },
      { name: 'Cable woodchoppers', equipment: 'Cable', defaults: std('2×10', '3×12', '3×15', '4×15') },
      { name: 'Cable crunches', equipment: 'Cable', defaults: std('2×12', '3×15', '4×15', '4×20') },
      { name: 'Ab wheel rollouts', equipment: 'Other', defaults: std('2×8', '3×10', '4×12', '4×15') },
    ],
  },
  {
    id: 'cardio',
    category: 'Cardio & HIIT',
    items: [
      { name: 'Brisk walk', equipment: 'Cardio', defaults: std('20 min', '20–30 min', '30–45 min', '45 min') },
      { name: 'Jogging', equipment: 'Cardio', defaults: std('15 min', '20–30 min', '30–45 min', '45 min') },
      { name: 'Running', equipment: 'Cardio', defaults: std('20 min', '20–30 min', '30–45 min', '45 min') },
      { name: 'Sprint intervals', equipment: 'Cardio', defaults: std('3×30 sec', '4×30 sec', '6×30 sec', '8×30 sec') },
      { name: 'Cycling', equipment: 'Cardio', defaults: std('20 min', '30 min', '30–45 min', '45 min') },
      { name: 'Stationary bike', equipment: 'Cardio', defaults: std('15 min', '20–30 min', '30 min', '45 min') },
      { name: 'Jump rope', equipment: 'Cardio', defaults: std('2×30 sec', '3×45 sec', '4×60 sec', '5×60 sec') },
      { name: 'Rowing machine', equipment: 'Cardio', defaults: std('10 min', '15 min', '20 min', '30 min') },
      { name: 'Elliptical', equipment: 'Cardio', defaults: std('15 min', '20–30 min', '30 min', '40 min') },
      { name: 'Stair climber', equipment: 'Cardio', defaults: std('10 min', '15 min', '20 min', '30 min') },
      { name: 'Swimming', equipment: 'Cardio', defaults: std('15 min', '20–30 min', '30–45 min', '45 min') },
      { name: 'Burpees', equipment: 'Bodyweight', defaults: std('2×8', '3×10', '4×12', '5×15') },
      { name: 'Jumping jacks', equipment: 'Bodyweight', defaults: std('2×30 sec', '3×45 sec', '4×45 sec', '4×60 sec') },
      { name: 'High knees', equipment: 'Bodyweight', defaults: std('2×30 sec', '3×30 sec', '4×45 sec', '4×60 sec') },
      { name: 'Box jumps', equipment: 'Bodyweight', defaults: std('2×6', '3×8', '4×10', '4×12') },
      { name: 'Kettlebell swings', equipment: 'Kettlebell', defaults: std('2×12', '3×15', '4×20', '5×20') },
      { name: 'Battle ropes', equipment: 'Other', defaults: std('2×30 sec', '3×30 sec', '4×45 sec', '5×45 sec') },
      { name: 'Shadow boxing', equipment: 'Cardio', defaults: std('3×60 sec', '4×60 sec', '5×60 sec', '6×60 sec') },
    ],
  },
  {
    id: 'mobility',
    category: 'Mobility & Recovery',
    items: [
      { name: 'Dynamic warm-up', equipment: 'Bodyweight', defaults: std('5 min', '8 min', '10 min', '10 min') },
      { name: 'Full-body stretching', equipment: 'Bodyweight', defaults: std('10 min', '10 min', '15 min', '20 min') },
      { name: 'Light recovery walk', equipment: 'Cardio', defaults: std('15 min', '20–30 min', '30 min', '30–45 min') },
      { name: 'Foam rolling', equipment: 'Other', defaults: std('5 min', '10 min', '10 min', '15 min') },
      { name: 'Hip flexor stretch', equipment: 'Bodyweight', defaults: std('2×30 sec', '3×30 sec', '3×45 sec', '3×60 sec') },
      { name: 'Hamstring stretch', equipment: 'Bodyweight', defaults: std('2×30 sec', '3×30 sec', '3×45 sec', '3×60 sec') },
      { name: 'Shoulder mobility flow', equipment: 'Band', defaults: std('2×10', '3×10', '3×12', '3×15') },
      { name: 'Cat-cow stretch', equipment: 'Bodyweight', defaults: std('2×8', '3×10', '3×12', '3×15') },
      { name: 'Child’s pose', equipment: 'Bodyweight', defaults: std('2×30 sec', '3×45 sec', '3×60 sec', '3×60 sec') },
      { name: 'Thoracic spine rotations', equipment: 'Bodyweight', defaults: std('2×8', '3×10', '3×12', '3×12') },
      { name: 'Ankle mobility drills', equipment: 'Bodyweight', defaults: std('2×10', '3×12', '3×12', '3×15') },
      { name: 'World’s greatest stretch', equipment: 'Bodyweight', defaults: std('2×6', '3×8', '3×10', '4×10') },
      { name: 'Yoga flow', equipment: 'Bodyweight', defaults: std('10 min', '15 min', '20 min', '30 min') },
      { name: 'Deep breathing cooldown', equipment: 'Bodyweight', defaults: std('5 min', '5 min', '10 min', '10 min') },
    ],
  },
];

export const ALL_EXERCISES: FlattenedExercise[] = EXERCISE_CATALOG.flatMap((group) =>
  group.items.map((item) => ({
    ...item,
    categoryId: group.id,
    category: group.category,
  })),
);

export function filterExercises(params: {
  categoryId?: string;
  equipment?: 'All' | ExerciseEquipment;
  query?: string;
}): FlattenedExercise[] {
  const categoryId = params.categoryId ?? 'all';
  const equipment = params.equipment ?? 'All';
  const normalizedQuery = (params.query ?? '').trim().toLowerCase();

  return ALL_EXERCISES.filter((ex) => {
    if (categoryId !== 'all' && ex.categoryId !== categoryId) return false;
    if (equipment !== 'All' && ex.equipment !== equipment) return false;
    if (normalizedQuery) {
      const haystack = `${ex.name} ${ex.category} ${ex.equipment}`.toLowerCase();
      if (!haystack.includes(normalizedQuery)) return false;
    }
    return true;
  });
}

export function getSuggestedSetsReps(exerciseName: string, level: FitnessLevel): string {
  const normalized = exerciseName.trim().toLowerCase();
  const match = ALL_EXERCISES.find((item) => item.name.toLowerCase() === normalized);
  return match ? match.defaults[level] : DEFAULT_SETS_REPS_BY_LEVEL[level];
}

export function formatLevelLabel(level?: FitnessLevel): string {
  if (!level) return '';
  return level.charAt(0).toUpperCase() + level.slice(1);
}
