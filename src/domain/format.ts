import type { SetLog } from './types';

/** "40 × 8, 8, 7" when all sets share a weight, else "40×8, 35×10". */
export function formatSets(sets: Pick<SetLog, 'weightKg' | 'reps'>[]): string {
  if (!sets.length) return '';
  if (sets.every((s) => s.weightKg === sets[0].weightKg)) {
    return `${sets[0].weightKg} × ${sets.map((s) => s.reps).join(', ')}`;
  }
  return sets.map((s) => `${s.weightKg}×${s.reps}`).join(', ');
}

export function formatDate(ts: number): string {
  return new Date(ts).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}
