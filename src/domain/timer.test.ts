import { expect, test } from 'vitest';
import { restRemaining } from './timer';

test('counts down from the start timestamp', () => {
  expect(restRemaining(1000, 120, 1000 + 45_000)).toBe(75);
});
test('never goes below zero', () => {
  expect(restRemaining(1000, 120, 1000 + 200_000)).toBe(0);
});
