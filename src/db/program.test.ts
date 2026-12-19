import { beforeEach, expect, test } from 'vitest';
import { db, ensureSeeded, resetDb } from './db';
import { historyFor } from './history';
import { addItem, createExercise, moveItem, removeItem, replaceExercise, updateItem } from './program';
import { finishSession, startSession, upsertSet } from './sessions';

beforeEach(async () => {
  await resetDb();
  await ensureSeeded();
});

const upperA = async () => (await db.programDays.get('upperA'))!;

test('creating an exercise gives a unique id and default rest by kind', async () => {
  const id = await createExercise({ name: 'Machine chest press', kind: 'compound', equipment: 'machine' });
  expect(id).not.toBe('machine-chest-press');
  expect((await db.exercises.get(id))!.restSec).toBe(120);
  const iso = await createExercise({ name: 'Wrist curl', kind: 'isolation', equipment: 'dumbbell' });
  expect((await db.exercises.get(iso))!.restSec).toBe(90);
});

test('replacing an exercise keeps sets and reps, and old history stays', async () => {
  const s = await startSession('upperA', 1);
  await upsertSet({ sessionId: s, exerciseId: 'bench-press', setIndex: 0, weightKg: 40, reps: 8, done: true, doneAt: 1 });
  await finishSession(s, 2);
  const id = await createExercise({ name: 'Smith machine bench', kind: 'compound', equipment: 'machine' });
  await replaceExercise('upperA', 0, id);
  expect((await upperA()).items[0]).toEqual({ exerciseId: id, sets: 3, repMin: 6, repMax: 8 });
  expect(await historyFor('bench-press')).toHaveLength(1);
});

test('removing an item only affects that day', async () => {
  await removeItem('lowerA', 3); // leg extension
  expect((await db.programDays.get('lowerA'))!.items.map((i) => i.exerciseId)).not.toContain('leg-extension');
  expect((await db.programDays.get('lowerB'))!.items.map((i) => i.exerciseId)).toContain('leg-extension');
});

test('moving an item swaps it with its neighbour; moving past the end does nothing', async () => {
  await moveItem('upperA', 0, 1);
  expect((await upperA()).items.slice(0, 2).map((i) => i.exerciseId)).toEqual(['chest-supported-row', 'bench-press']);
  await moveItem('upperA', 0, -1);
  expect((await upperA()).items[0].exerciseId).toBe('chest-supported-row');
});

test('updating sets and reps', async () => {
  await updateItem('upperA', 0, { sets: 4, repMin: 5, repMax: null });
  expect((await upperA()).items[0]).toMatchObject({ sets: 4, repMin: 5, repMax: null });
});

test('adding an item appends 3 x 8-12 by default', async () => {
  await addItem('upperA', 'leg-press');
  const items = (await upperA()).items;
  expect(items[items.length - 1]).toEqual({ exerciseId: 'leg-press', sets: 3, repMin: 8, repMax: 12 });
});
