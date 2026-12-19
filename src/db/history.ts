import type { Session, SetLog } from '../domain/types';
import { db } from './db';
import { finishedSessions } from './sessions';

/** Finished sessions containing this exercise, newest first, with their done sets. */
export async function historyFor(exerciseId: string): Promise<{ session: Session; sets: SetLog[] }[]> {
  const sets = await db.sets.where('exerciseId').equals(exerciseId).and((s) => s.done).toArray();
  const bySession = new Map<number, SetLog[]>();
  for (const s of sets) {
    const list = bySession.get(s.sessionId) ?? [];
    list.push(s);
    bySession.set(s.sessionId, list);
  }
  return (await finishedSessions())
    .filter((sess) => bySession.has(sess.id!))
    .map((session) => ({ session, sets: bySession.get(session.id!)!.sort((a, b) => a.setIndex - b.setIndex) }));
}

export async function lastSetsFor(exerciseId: string): Promise<SetLog[]> {
  return (await historyFor(exerciseId))[0]?.sets ?? [];
}
