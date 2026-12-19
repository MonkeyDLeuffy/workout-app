import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, test } from 'vitest';
import App from '../App';
import { db, ensureSeeded, resetDb } from '../db/db';

beforeEach(async () => {
  await resetDb();
  await ensureSeeded();
  window.location.hash = '#/program';
});

test('replace bench press with a new exercise from the editor', async () => {
  render(<App />);
  const card = await screen.findByRole('region', { name: 'Barbell bench press' });
  await userEvent.click(within(card).getByRole('button', { name: 'Replace' }));
  await userEvent.selectOptions(within(card).getByLabelText('Exercise'), 'new');
  await userEvent.type(within(card).getByLabelText('Name'), 'Smith machine bench');
  await userEvent.click(within(card).getByRole('button', { name: 'Use' }));
  const replaced = await screen.findByRole('region', { name: 'Smith machine bench' });
  expect(within(replaced).getByLabelText('Sets')).toHaveValue('3');
  expect((await db.programDays.get('upperA'))!.items[0].exerciseId).toBe('smith-machine-bench');
});

test('switching day shows that day', async () => {
  render(<App />);
  await screen.findByRole('region', { name: 'Barbell bench press' });
  await userEvent.click(screen.getByRole('button', { name: 'Lower B' }));
  expect(await screen.findByRole('region', { name: 'Leg press' })).toBeInTheDocument();
});

test('editing reps saves on blur', async () => {
  render(<App />);
  const card = await screen.findByRole('region', { name: 'Barbell bench press' });
  const max = within(card).getByLabelText('Max reps');
  await userEvent.clear(max);
  await userEvent.type(max, '10');
  await userEvent.tab();
  await expect.poll(async () => (await db.programDays.get('upperA'))!.items[0].repMax).toBe(10);
});
