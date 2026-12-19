import { render, screen } from '@testing-library/react';
import { beforeEach, expect, test } from 'vitest';
import App from '../App';
import { ensureSeeded, resetDb } from '../db/db';
import { finishSession, startSession, upsertSet } from '../db/sessions';

beforeEach(async () => {
  await resetDb();
  await ensureSeeded();
});

async function session(at: number, sets: [number, number][]) {
  const id = await startSession('upperA', at);
  for (const [i, [w, r]] of sets.entries()) {
    await upsertSet({ sessionId: id, exerciseId: 'bench-press', setIndex: i, weightKg: w, reps: r, done: true, doneAt: at });
  }
  await finishSession(id, at + 1);
}

test('lists sessions newest first with their sets', async () => {
  await session(Date.UTC(2026, 11, 1, 12), [[40, 8], [40, 8], [40, 7]]);
  await session(Date.UTC(2026, 11, 8, 12), [[42.5, 6], [42.5, 6], [42.5, 6]]);
  window.location.hash = '#/history/bench-press';
  render(<App />);
  expect(await screen.findByRole('heading', { name: 'Barbell bench press' })).toBeInTheDocument();
  const items = await screen.findAllByRole('listitem');
  expect(items[0]).toHaveTextContent('42.5 × 6, 6, 6');
  expect(items[1]).toHaveTextContent('40 × 8, 8, 7');
});

test('shows an empty state with no sessions', async () => {
  window.location.hash = '#/history/bench-press';
  render(<App />);
  expect(await screen.findByText('No sessions yet')).toBeInTheDocument();
});

test('progress list on home reaches history of exercises no longer in the program', async () => {
  await session(Date.UTC(2026, 11, 1, 12), [[40, 8]]);
  const { db } = await import('../db/db');
  const day = (await db.programDays.get('upperA'))!;
  await db.programDays.put({ ...day, items: day.items.slice(1) });
  window.location.hash = '#/progress';
  render(<App />);
  const link = await screen.findByRole('link', { name: /Barbell bench press/ });
  link.click();
  expect(await screen.findByRole('heading', { level: 1, name: 'Barbell bench press' })).toBeInTheDocument();
});

test('home links to progress', async () => {
  window.location.hash = '';
  render(<App />);
  expect(await screen.findByRole('link', { name: 'Progress' })).toBeInTheDocument();
});
