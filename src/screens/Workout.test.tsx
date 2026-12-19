import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, test } from 'vitest';
import App from '../App';
import { db, ensureSeeded, resetDb } from '../db/db';
import { finishSession, setsForSession, startSession, upsertSet } from '../db/sessions';

beforeEach(async () => {
  await resetDb();
  await ensureSeeded();
  localStorage.clear();
  window.location.hash = '';
});

async function finishedUpperA(weightKg: number, reps: number) {
  const id = await startSession('upperA', 1);
  for (let i = 0; i < 3; i++) {
    await upsertSet({ sessionId: id, exerciseId: 'bench-press', setIndex: i, weightKg, reps, done: true, doneAt: 1 });
  }
  await finishSession(id, 2);
}

const benchCard = () => screen.getByRole('region', { name: 'Barbell bench press' });

test('home shows Upper A as the next workout on a fresh install', async () => {
  render(<App />);
  expect(await screen.findByText('Upper A')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Start' })).toBeInTheDocument();
});

test('starting shows bench press with 3 set rows', async () => {
  render(<App />);
  await userEvent.click(await screen.findByRole('button', { name: 'Start' }));
  const card = await screen.findByRole('region', { name: 'Barbell bench press' });
  expect(within(card).getAllByLabelText(/weight/i)).toHaveLength(3);
});

test('prefills last weights and shows the progression hint', async () => {
  await finishedUpperA(40, 8);
  render(<App />);
  await userEvent.click(await screen.findByRole('button', { name: /upper a/i }));
  await userEvent.click(await screen.findByRole('button', { name: 'Start' }));
  const card = await screen.findByRole('region', { name: 'Barbell bench press' });
  expect(within(card).getAllByLabelText(/weight/i)[0]).toHaveValue('40');
  expect(within(card).getByText(/Last time: 40 × 8, 8, 8/)).toBeInTheDocument();
  expect(within(card).getByText(/42.5/)).toBeInTheDocument();
});

test('ticking a set saves it as done', async () => {
  render(<App />);
  await userEvent.click(await screen.findByRole('button', { name: 'Start' }));
  await screen.findByRole('region', { name: 'Barbell bench press' });
  const card = benchCard();
  await userEvent.type(within(card).getAllByLabelText(/weight/i)[0], '40');
  await userEvent.type(within(card).getAllByLabelText(/reps/i)[0], '8');
  await userEvent.click(within(card).getAllByRole('button', { name: /tick set/i })[0]);
  const session = (await db.sessions.toArray())[0];
  await expect.poll(async () => (await setsForSession(session.id!))[0]?.done).toBe(true);
});

test('a weight typed with a comma is stored as a decimal', async () => {
  render(<App />);
  await userEvent.click(await screen.findByRole('button', { name: 'Start' }));
  await screen.findByRole('region', { name: 'Barbell bench press' });
  const card = benchCard();
  await userEvent.type(within(card).getAllByLabelText(/weight/i)[0], '42,5');
  await userEvent.type(within(card).getAllByLabelText(/reps/i)[0], '6');
  await userEvent.click(within(card).getAllByRole('button', { name: /tick set/i })[0]);
  const session = (await db.sessions.toArray())[0];
  await expect.poll(async () => (await setsForSession(session.id!))[0]?.weightKg).toBe(42.5);
});

test('after finishing, home shows Lower A next', async () => {
  render(<App />);
  await userEvent.click(await screen.findByRole('button', { name: 'Start' }));
  await screen.findByRole('region', { name: 'Barbell bench press' });
  const card = benchCard();
  await userEvent.type(within(card).getAllByLabelText(/weight/i)[0], '40');
  await userEvent.type(within(card).getAllByLabelText(/reps/i)[0], '8');
  await userEvent.click(within(card).getAllByRole('button', { name: /tick set/i })[0]);
  await userEvent.click(screen.getByRole('button', { name: 'Finish workout' }));
  expect(await screen.findByText('Lower A')).toBeInTheDocument();
});

test('home offers Resume when a workout is in progress', async () => {
  await startSession('upperB');
  render(<App />);
  expect(await screen.findByRole('button', { name: 'Resume' })).toBeInTheDocument();
});

test('ticking a set starts the rest timer for that exercise', async () => {
  render(<App />);
  await userEvent.click(await screen.findByRole('button', { name: 'Start' }));
  await screen.findByRole('region', { name: 'Barbell bench press' });
  const card = benchCard();
  await userEvent.type(within(card).getAllByLabelText(/weight/i)[0], '40');
  await userEvent.type(within(card).getAllByLabelText(/reps/i)[0], '8');
  expect(screen.queryByRole('timer')).not.toBeInTheDocument();
  await userEvent.click(within(card).getAllByRole('button', { name: /tick set/i })[0]);
  expect(await screen.findByRole('timer')).toHaveTextContent(/2:00|1:59/);
});
