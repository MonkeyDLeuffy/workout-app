import type { BodyweightEntry, Exercise, ProgramDay, Session, SetLog } from '../domain/types';
import { ALL_TABLES, db } from './db';

export type BackupV1 = {
  app: 'workout-tracker';
  version: 1;
  exportedAt: string;
  exercises: Exercise[];
  programDays: ProgramDay[];
  sessions: Session[];
  sets: SetLog[];
  bodyweight: BodyweightEntry[];
};

export async function exportData(): Promise<BackupV1> {
  return {
    app: 'workout-tracker',
    version: 1,
    exportedAt: new Date().toISOString(),
    exercises: await db.exercises.toArray(),
    programDays: await db.programDays.toArray(),
    sessions: await db.sessions.toArray(),
    sets: await db.sets.toArray(),
    bodyweight: await db.bodyweight.toArray(),
  };
}

export async function importData(json: unknown): Promise<void> {
  const b = json as Partial<Record<string, unknown>> | null;
  if (!b || typeof b !== 'object' || b.app !== 'workout-tracker') throw new Error('Not a workout backup');
  if (b.version !== 1) throw new Error('Unsupported backup version');
  if (!ALL_TABLES.every((t) => Array.isArray(b[t]))) throw new Error('Not a workout backup');
  const data = b as unknown as BackupV1;
  await db.transaction('rw', ALL_TABLES.map((t) => db.table(t)), async () => {
    for (const t of ALL_TABLES) {
      await db.table(t).clear();
      await db.table(t).bulkAdd(data[t] as object[]);
    }
  });
}
