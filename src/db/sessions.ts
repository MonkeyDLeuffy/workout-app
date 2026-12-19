import type { DayId, Session, SetLog } from '../domain/types';
import { db } from './db';

export async function getActiveSession(): Promise<Session | undefined> {
  return db.sessions.filter((s) => s.finishedAt === null).first();
}

export async function startSession(dayId: DayId, now: number = Date.now()): Promise<number> {
  return db.transaction('rw', db.sessions, async () => {
    if (await getActiveSession()) throw new Error('A workout is already in progress');
    return (await db.sessions.add({ dayId, startedAt: now, finishedAt: null })) as number;
  });
}

export async function setsForSession(sessionId: number): Promise<SetLog[]> {
  return db.sets.where('sessionId').equals(sessionId).sortBy('setIndex');
}

export async function upsertSet(s: Omit<SetLog, 'id'>): Promise<void> {
  await db.transaction('rw', db.sets, async () => {
    const existing = await db.sets
      .where('[sessionId+exerciseId+setIndex]')
      .equals([s.sessionId, s.exerciseId, s.setIndex])
      .first();
    if (existing) await db.sets.put({ ...s, id: existing.id });
    else await db.sets.add(s);
  });
}

/** Update only the ticked flag of an already-saved set (used when its numbers are blank). */
export async function setDoneFlag(sessionId: number, exerciseId: string, setIndex: number, done: boolean): Promise<void> {
  await db.sets
    .where('[sessionId+exerciseId+setIndex]')
    .equals([sessionId, exerciseId, setIndex])
    .modify({ done, doneAt: done ? Date.now() : null });
}

export async function finishSession(id: number, now: number = Date.now()): Promise<void> {
  await db.transaction('rw', db.sessions, db.sets, async () => {
    await db.sets.where('sessionId').equals(id).and((s) => !s.done).delete();
    if ((await db.sets.where('sessionId').equals(id).count()) === 0) {
      await db.sessions.delete(id);
      return;
    }
    await db.sessions.update(id, { finishedAt: now });
  });
}

export async function discardSession(id: number): Promise<void> {
  await db.transaction('rw', db.sessions, db.sets, async () => {
    await db.sets.where('sessionId').equals(id).delete();
    await db.sessions.delete(id);
  });
}

export async function finishedSessions(): Promise<Session[]> {
  const all = await db.sessions.filter((s) => s.finishedAt !== null).toArray();
  return all.sort((a, b) => b.finishedAt! - a.finishedAt!);
}

export async function lastFinishedDayId(): Promise<DayId | null> {
  return (await finishedSessions())[0]?.dayId ?? null;
}
