import type { Exercise, ProgramItem, SetLog } from './types';

export type Prefill = { weightKg: number | null; reps: number | null };

export function prefill(item: ProgramItem, lastSets: SetLog[]): Prefill[] {
  const done = lastSets.filter((s) => s.done).sort((a, b) => a.setIndex - b.setIndex);
  return Array.from({ length: item.sets }, (_, i) => {
    const src = done[i] ?? done[done.length - 1];
    return src ? { weightKg: src.weightKg, reps: src.reps } : { weightKg: null, reps: null };
  });
}

export function incrementFor(ex: Exercise): number {
  return ex.equipment === 'dumbbell' ? 2 : 2.5;
}

/** Suggest more weight when every planned set hit the top of the rep range at the same weight. */
export function progressionHint(item: ProgramItem, ex: Exercise, lastSets: SetLog[]): { suggestKg: number } | null {
  if (item.repMax === null) return null;
  const done = lastSets.filter((s) => s.done);
  if (done.length < item.sets) return null;
  const weight = done[0].weightKg;
  if (!done.every((s) => s.weightKg === weight && s.reps >= item.repMax!)) return null;
  return { suggestKg: weight + incrementFor(ex) };
}

export function parseWeight(input: string): number | null {
  const s = input.trim().replace(',', '.');
  if (!/^-?\d+(\.\d+)?$/.test(s)) return null;
  return Number(s);
}

export function estimate1RM(weightKg: number, reps: number): number {
  return Math.round(weightKg * (1 + reps / 30) * 2) / 2;
}
