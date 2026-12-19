import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import RestTimer, { startRest } from './RestTimer';

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] });
  vi.setSystemTime(100_000);
});
afterEach(() => vi.useRealTimers());

test('shows 2:00 when a 120 s rest starts', () => {
  startRest(120);
  render(<RestTimer />);
  expect(screen.getByText('2:00')).toBeInTheDocument();
});

test('counts down as time passes', () => {
  startRest(120);
  render(<RestTimer />);
  act(() => {
    vi.advanceTimersByTime(45_000);
  });
  expect(screen.getByText('1:15')).toBeInTheDocument();
});

test('survives the app being reopened', () => {
  startRest(120);
  const first = render(<RestTimer />);
  first.unmount();
  vi.setSystemTime(130_000);
  render(<RestTimer />);
  expect(screen.getByText('1:30')).toBeInTheDocument();
});

test('Skip hides the timer', () => {
  startRest(120);
  render(<RestTimer />);
  act(() => screen.getByRole('button', { name: 'Skip' }).click());
  expect(screen.queryByText('2:00')).not.toBeInTheDocument();
});

test('+15 s adds time', () => {
  startRest(120);
  render(<RestTimer />);
  act(() => screen.getByRole('button', { name: '+15 s' }).click());
  expect(screen.getByText('2:15')).toBeInTheDocument();
});

test('picks up a rest started while it is mounted', () => {
  render(<RestTimer />);
  act(() => startRest(90));
  expect(screen.getByText('1:30')).toBeInTheDocument();
});
