import { beforeEach, expect, test } from 'vitest';
import { db, ensureSeeded, resetDb } from './db';
import { historyFor, lastSetsFor } from './history';
import { discardSession, finishSession, getActiveSession, lastFinishedDayId, setsForSession, startSession, upsertSet } from './sessions';

const set = (sessionId: number, setIndex: number, weightKg: number, reps: number, done = true) => ({
  sessionId, exerciseId: 'bench-press', setIndex, weightKg, reps, done, doneAt: done ? 1 : null,
});

beforeEach(async () => {
  await resetDb();
  await ensureSeeded();
});

test('an active session and its sets survive the app being closed', async () => {
  const id = await startSession('upperA', 1000);
  await upsertSet(set(id, 0, 40, 8));
  await upsertSet(set(id, 1, 40, 7));
  db.close();
  await db.open();
  const active = await getActiveSession();
  expect(active?.id).toBe(id);
  expect(await setsForSession(id)).toHaveLength(2);
});

test('upserting the same set twice keeps one row with the latest values', async () => {
  const id = await startSession('upperA');
  await upsertSet(set(id, 0, 40, 8));
  await upsertSet(set(id, 0, 42.5, 6));
  const rows = await setsForSession(id);
  expect(rows).toHaveLength(1);
  expect(rows[0]).toMatchObject({ weightKg: 42.5, reps: 6 });
});

test('finishing drops unticked sets', async () => {
  const id = await startSession('upperA');
  await upsertSet(set(id, 0, 40, 8));
  await upsertSet(set(id, 1, 40, 8, false));
  await finishSession(id, 5000);
  const rows = await setsForSession(id);
  expect(rows.map((r) => r.setIndex)).toEqual([0]);
  expect((await db.sessions.get(id))!.finishedAt).toBe(5000);
  expect(await getActiveSession()).toBeUndefined();
});

test('finishing a session with nothing ticked deletes it', async () => {
  const id = await startSession('upperA');
  await upsertSet(set(id, 0, 40, 8, false));
  await finishSession(id);
  expect(await db.sessions.get(id)).toBeUndefined();
  expect(await lastFinishedDayId()).toBeNull();
});

test('lastFinishedDayId returns the most recently finished day', async () => {
  const a = await startSession('upperA', 1);
  await upsertSet(set(a, 0, 40, 8));
  await finishSession(a, 2);
  const b = await startSession('lowerA', 3);
  await upsertSet({ ...set(b, 0, 60, 8), exerciseId: 'back-squat' });
  await finishSession(b, 4);
  expect(await lastFinishedDayId()).toBe('lowerA');
});

test('lastSetsFor ignores the active session', async () => {
  const a = await startSession('upperA', 1);
  await upsertSet(set(a, 0, 40, 8));
  await finishSession(a, 2);
  const b = await startSession('upperB', 3);
  await upsertSet(set(b, 0, 50, 8));
  const last = await lastSetsFor('bench-press');
  expect(last.map((s) => s.weightKg)).toEqual([40]);
});

test('history of an exercise removed from the program is still returned', async () => {
  const a = await startSession('upperA', 1);
  await upsertSet(set(a, 0, 40, 8));
  await finishSession(a, 2);
  const day = (await db.programDays.get('upperA'))!;
  await db.programDays.put({ ...day, items: day.items.filter((i) => i.exerciseId !== 'bench-press') });
  const hist = await historyFor('bench-press');
  expect(hist).toHaveLength(1);
  expect(hist[0].sets[0].weightKg).toBe(40);
});

test('starting a second session while one is active throws', async () => {
  await startSession('upperA');
  await expect(startSession('lowerA')).rejects.toThrow();
});

test('discarding removes the session and its sets', async () => {
  const id = await startSession('upperA');
  await upsertSet(set(id, 0, 40, 8));
  await discardSession(id);
  expect(await getActiveSession()).toBeUndefined();
  expect(await setsForSession(id)).toHaveLength(0);
});
