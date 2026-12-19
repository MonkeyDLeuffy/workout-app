import { beforeEach, expect, test } from 'vitest';
import { db, ensureSeeded, resetDb } from './db';

beforeEach(async () => {
  await resetDb();
});

test('seeds the four program days in rotation order', async () => {
  await ensureSeeded();
  const days = await db.programDays.orderBy('order').toArray();
  expect(days.map((d) => d.id)).toEqual(['upperA', 'lowerA', 'upperB', 'lowerB']);
});

test('Upper A starts with bench press 3 x 6-8', async () => {
  await ensureSeeded();
  const upperA = await db.programDays.get('upperA');
  expect(upperA!.items[0]).toEqual({ exerciseId: 'bench-press', sets: 3, repMin: 6, repMax: 8 });
});

test('Lower B ends with hanging knee raise for max reps', async () => {
  await ensureSeeded();
  const lowerB = await db.programDays.get('lowerB');
  const last = lowerB!.items[lowerB!.items.length - 1];
  expect(last.exerciseId).toBe('hanging-knee-raise');
  expect(last.repMax).toBeNull();
});

test('seeding twice does not duplicate', async () => {
  await ensureSeeded();
  await ensureSeeded();
  expect(await db.programDays.count()).toBe(4);
});

test('every program item points to an existing exercise', async () => {
  await ensureSeeded();
  const days = await db.programDays.toArray();
  for (const d of days) {
    for (const item of d.items) {
      expect(await db.exercises.get(item.exerciseId), item.exerciseId).toBeDefined();
    }
  }
});
