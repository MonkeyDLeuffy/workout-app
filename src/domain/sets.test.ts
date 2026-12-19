import { describe, expect, test } from 'vitest';
import { estimate1RM, parseWeight, prefill, progressionHint } from './sets';
import type { Exercise, ProgramItem, SetLog } from './types';

const done = (setIndex: number, weightKg: number, reps: number, isDone = true): SetLog => ({
  sessionId: 1, exerciseId: 'x', setIndex, weightKg, reps, done: isDone, doneAt: isDone ? 1 : null,
});
const bench: ProgramItem = { exerciseId: 'bench-press', sets: 3, repMin: 6, repMax: 8 };
const barbell: Exercise = { id: 'bench-press', name: 'Bench', kind: 'compound', equipment: 'barbell', restSec: 120 };

describe('prefill', () => {
  test('copies last session set by set', () => {
    expect(prefill(bench, [done(0, 40, 8), done(1, 40, 8), done(2, 40, 7)])).toEqual([
      { weightKg: 40, reps: 8 }, { weightKg: 40, reps: 8 }, { weightKg: 40, reps: 7 },
    ]);
  });
  test('repeats the last done set when last session had fewer sets', () => {
    expect(prefill(bench, [done(0, 40, 8), done(1, 37.5, 8)])[2]).toEqual({ weightKg: 37.5, reps: 8 });
  });
  test('is empty with no history', () => {
    expect(prefill(bench, [])).toEqual([
      { weightKg: null, reps: null }, { weightKg: null, reps: null }, { weightKg: null, reps: null },
    ]);
  });
  test('ignores unticked sets', () => {
    expect(prefill(bench, [done(0, 40, 8), done(1, 99, 1, false)])[1]).toEqual({ weightKg: 40, reps: 8 });
  });
});

describe('progressionHint', () => {
  test('barbell: top of range on every set suggests +2.5 kg', () => {
    expect(progressionHint(bench, barbell, [done(0, 40, 8), done(1, 40, 8), done(2, 40, 8)])).toEqual({ suggestKg: 42.5 });
  });
  test('no hint when one set fell short', () => {
    expect(progressionHint(bench, barbell, [done(0, 40, 8), done(1, 40, 8), done(2, 40, 7)])).toBeNull();
  });
  test('dumbbell suggests +2 kg', () => {
    const item: ProgramItem = { exerciseId: 'idb', sets: 3, repMin: 8, repMax: 10 };
    const db: Exercise = { ...barbell, equipment: 'dumbbell' };
    expect(progressionHint(item, db, [done(0, 20, 10), done(1, 20, 10), done(2, 20, 10)])).toEqual({ suggestKg: 22 });
  });
  test('assisted pull-ups suggest less assistance', () => {
    const item: ProgramItem = { exerciseId: 'pull-up', sets: 3, repMin: 6, repMax: 10 };
    const bw: Exercise = { ...barbell, equipment: 'bodyweight' };
    expect(progressionHint(item, bw, [done(0, -20, 10), done(1, -20, 10), done(2, -20, 10)])).toEqual({ suggestKg: -17.5 });
  });
  test('no hint for max-reps exercises', () => {
    const item: ProgramItem = { exerciseId: 'k', sets: 3, repMin: 1, repMax: null };
    expect(progressionHint(item, barbell, [done(0, 0, 20), done(1, 0, 20), done(2, 0, 20)])).toBeNull();
  });
  test('no hint when fewer sets were done than planned', () => {
    expect(progressionHint(bench, barbell, [done(0, 40, 8), done(1, 40, 8)])).toBeNull();
  });
  test('no hint when sets were done at different weights', () => {
    expect(progressionHint(bench, barbell, [done(0, 40, 8), done(1, 40, 8), done(2, 35, 8)])).toBeNull();
  });
});

describe('parseWeight', () => {
  test.each([
    ['42,5', 42.5], ['42.5', 42.5], [' 40 ', 40], ['-20', -20], ['', null], ['abc', null], ['4a', null],
  ])('%s -> %s', (input, out) => {
    expect(parseWeight(input)).toBe(out);
  });
});

test('estimate1RM uses Epley rounded to 0.5', () => {
  expect(estimate1RM(100, 5)).toBe(116.5);
});
