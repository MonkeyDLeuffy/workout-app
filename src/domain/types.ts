export type Equipment = 'barbell' | 'dumbbell' | 'machine' | 'cable' | 'bodyweight';
export type Exercise = {
  id: string;
  name: string;
  kind: 'compound' | 'isolation';
  equipment: Equipment;
  restSec: number;
};
/** repMax null = "max reps" */
export type ProgramItem = { exerciseId: string; sets: number; repMin: number; repMax: number | null };
export type DayId = 'upperA' | 'lowerA' | 'upperB' | 'lowerB';
export type ProgramDay = { id: DayId; name: string; order: number; items: ProgramItem[] };
export type Session = { id?: number; dayId: DayId; startedAt: number; finishedAt: number | null };
/** weightKg: added load; negative = machine assistance; 0 = bodyweight only */
export type SetLog = {
  id?: number;
  sessionId: number;
  exerciseId: string;
  setIndex: number;
  weightKg: number;
  reps: number;
  done: boolean;
  doneAt: number | null;
};
export type BodyweightEntry = { id?: number; date: string; weightKg: number };
