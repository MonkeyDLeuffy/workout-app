import type { Equipment, Exercise, ProgramDay } from './types';

function ex(id: string, name: string, kind: Exercise['kind'], equipment: Equipment): Exercise {
  return { id, name, kind, equipment, restSec: kind === 'compound' ? 120 : 90 };
}

export const SEED_EXERCISES: Exercise[] = [
  ex('bench-press', 'Barbell bench press', 'compound', 'barbell'),
  ex('chest-supported-row', 'Chest-supported row', 'compound', 'machine'),
  ex('db-shoulder-press', 'Seated DB shoulder press', 'compound', 'dumbbell'),
  ex('lat-pulldown', 'Lat pulldown', 'compound', 'cable'),
  ex('cable-lateral-raise', 'Cable lateral raise', 'isolation', 'cable'),
  ex('ez-bar-curl', 'EZ-bar curl', 'isolation', 'barbell'),
  ex('triceps-pushdown', 'Triceps pushdown', 'isolation', 'cable'),
  ex('back-squat', 'Back squat', 'compound', 'barbell'),
  ex('romanian-deadlift', 'Romanian deadlift', 'compound', 'barbell'),
  ex('lying-leg-curl', 'Lying leg curl', 'isolation', 'machine'),
  ex('leg-extension', 'Leg extension', 'isolation', 'machine'),
  ex('standing-calf-raise', 'Standing calf raise', 'isolation', 'machine'),
  ex('cable-crunch', 'Cable crunch', 'isolation', 'cable'),
  ex('incline-db-press', 'Incline DB press', 'compound', 'dumbbell'),
  ex('pull-up', 'Pull-ups (assisted)', 'compound', 'bodyweight'),
  ex('seated-cable-row', 'Seated cable row', 'compound', 'cable'),
  ex('machine-chest-press', 'Machine chest press', 'compound', 'machine'),
  ex('db-lateral-raise', 'DB lateral raise', 'isolation', 'dumbbell'),
  ex('reverse-pec-deck', 'Reverse pec deck', 'isolation', 'machine'),
  ex('incline-db-curl', 'Incline DB curl', 'isolation', 'dumbbell'),
  ex('overhead-cable-triceps', 'Overhead cable triceps extension', 'isolation', 'cable'),
  ex('leg-press', 'Leg press', 'compound', 'machine'),
  ex('seated-leg-curl', 'Seated leg curl', 'isolation', 'machine'),
  ex('seated-calf-raise', 'Seated calf raise', 'isolation', 'machine'),
  ex('hanging-knee-raise', 'Hanging knee raise', 'isolation', 'bodyweight'),
];

const i = (exerciseId: string, sets: number, repMin: number, repMax: number | null) => ({
  exerciseId,
  sets,
  repMin,
  repMax,
});

export const SEED_PROGRAM: ProgramDay[] = [
  {
    id: 'upperA',
    name: 'Upper A',
    order: 0,
    items: [
      i('bench-press', 3, 6, 8),
      i('chest-supported-row', 3, 8, 10),
      i('db-shoulder-press', 3, 8, 10),
      i('lat-pulldown', 3, 10, 12),
      i('cable-lateral-raise', 2, 12, 15),
      i('ez-bar-curl', 2, 10, 12),
      i('triceps-pushdown', 2, 10, 12),
    ],
  },
  {
    id: 'lowerA',
    name: 'Lower A',
    order: 1,
    items: [
      i('back-squat', 3, 6, 8),
      i('romanian-deadlift', 3, 8, 10),
      i('lying-leg-curl', 3, 10, 12),
      i('leg-extension', 2, 12, 15),
      i('standing-calf-raise', 3, 10, 15),
      i('cable-crunch', 2, 10, 15),
    ],
  },
  {
    id: 'upperB',
    name: 'Upper B',
    order: 2,
    items: [
      i('incline-db-press', 3, 8, 10),
      i('pull-up', 3, 6, 10),
      i('seated-cable-row', 3, 10, 12),
      i('machine-chest-press', 2, 10, 12),
      i('db-lateral-raise', 3, 12, 15),
      i('reverse-pec-deck', 2, 12, 15),
      i('incline-db-curl', 2, 10, 12),
      i('overhead-cable-triceps', 2, 10, 12),
    ],
  },
  {
    id: 'lowerB',
    name: 'Lower B',
    order: 3,
    items: [
      i('leg-press', 3, 10, 12),
      i('seated-leg-curl', 3, 10, 12),
      i('leg-extension', 3, 12, 15),
      i('seated-calf-raise', 3, 12, 15),
      i('hanging-knee-raise', 3, 1, null),
    ],
  },
];
