import { beforeEach, expect, test } from 'vitest';
import { exportData, importData } from './backup';
import { db, ensureSeeded, resetDb } from './db';
import { finishSession, startSession, upsertSet } from './sessions';

beforeEach(async () => {
  await resetDb();
  await ensureSeeded();
  const s = await startSession('upperA', 1);
  await upsertSet({ sessionId: s, exerciseId: 'bench-press', setIndex: 0, weightKg: 42.5, reps: 7, done: true, doneAt: 1 });
  await finishSession(s, 2);
  await db.bodyweight.add({ date: '2026-12-19', weightKg: 51.2 });
});

test('export then import restores everything', async () => {
  const backup = JSON.parse(JSON.stringify(await exportData()));
  expect(backup).toMatchObject({ app: 'workout-tracker', version: 1 });
  await resetDb();
  await importData(backup);
  expect(await db.programDays.count()).toBe(4);
  expect(await db.sessions.count()).toBe(1);
  expect((await db.sets.toArray())[0]).toMatchObject({ weightKg: 42.5, reps: 7 });
  expect((await db.bodyweight.toArray())[0].weightKg).toBe(51.2);
});

test('a file that is not a backup is rejected and data is untouched', async () => {
  await expect(importData({})).rejects.toThrow('Not a workout backup');
  await expect(importData(null)).rejects.toThrow('Not a workout backup');
  expect(await db.sessions.count()).toBe(1);
});

test('a newer backup version is rejected', async () => {
  const backup = { ...(await exportData()), version: 2 };
  await expect(importData(backup)).rejects.toThrow('Unsupported backup version');
  expect(await db.sessions.count()).toBe(1);
});

test('a backup with a broken table is rejected and data is untouched', async () => {
  const backup = { ...(await exportData()), sets: 'oops' };
  await expect(importData(backup)).rejects.toThrow('Not a workout backup');
  expect(await db.sets.count()).toBe(1);
});
