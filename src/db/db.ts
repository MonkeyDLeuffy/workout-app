import Dexie, { type EntityTable } from 'dexie';
import { SEED_EXERCISES, SEED_PROGRAM } from '../domain/seed';
import type { BodyweightEntry, Exercise, ProgramDay, Session, SetLog } from '../domain/types';

export class WorkoutDB extends Dexie {
  exercises!: EntityTable<Exercise, 'id'>;
  programDays!: EntityTable<ProgramDay, 'id'>;
  sessions!: EntityTable<Session, 'id'>;
  sets!: EntityTable<SetLog, 'id'>;
  bodyweight!: EntityTable<BodyweightEntry, 'id'>;

  constructor() {
    super('workout-tracker');
    this.version(1).stores({
      exercises: 'id',
      programDays: 'id, order',
      sessions: '++id, dayId, startedAt, finishedAt',
      sets: '++id, sessionId, exerciseId, [exerciseId+sessionId], [sessionId+exerciseId+setIndex]',
      bodyweight: '++id, &date',
    });
  }
}

export const db = new WorkoutDB();

export const ALL_TABLES = ['exercises', 'programDays', 'sessions', 'sets', 'bodyweight'] as const;

export async function ensureSeeded(): Promise<void> {
  await db.transaction('rw', db.exercises, db.programDays, async () => {
    if ((await db.programDays.count()) > 0) return;
    await db.exercises.bulkPut(SEED_EXERCISES);
    await db.programDays.bulkPut(SEED_PROGRAM);
  });
}

/** Clears every table (used by tests). */
export async function resetDb(): Promise<void> {
  await Promise.all(ALL_TABLES.map((t) => db.table(t).clear()));
}
