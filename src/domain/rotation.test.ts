import { expect, test } from 'vitest';
import { nextDayId } from './rotation';
import { SEED_PROGRAM } from './seed';

test('starts with Upper A when nothing is finished', () => {
  expect(nextDayId(SEED_PROGRAM, null)).toBe('upperA');
});
test('goes to the day after the last finished one', () => {
  expect(nextDayId(SEED_PROGRAM, 'upperA')).toBe('lowerA');
});
test('wraps from Lower B back to Upper A', () => {
  expect(nextDayId(SEED_PROGRAM, 'lowerB')).toBe('upperA');
});
