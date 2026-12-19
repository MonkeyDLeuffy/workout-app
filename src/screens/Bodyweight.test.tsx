import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, test } from 'vitest';
import App from '../App';
import { db, resetDb } from '../db/db';

beforeEach(async () => {
  await resetDb();
  window.location.hash = '#/bodyweight';
});

async function log(weight: string, date: string) {
  const w = await screen.findByLabelText('Weight (kg)');
  await userEvent.clear(w);
  await userEvent.type(w, weight);
  const d = screen.getByLabelText('Date');
  await userEvent.clear(d);
  await userEvent.type(d, date);
  await userEvent.click(screen.getByRole('button', { name: 'Save' }));
}

test('saving a comma weight shows it as a decimal', async () => {
  render(<App />);
  await log('51,2', '2026-12-19');
  expect(await screen.findByText('51.2 kg')).toBeInTheDocument();
});

test('saving the same date twice keeps one entry', async () => {
  render(<App />);
  await log('51', '2026-12-19');
  await screen.findByText('51 kg');
  await log('51.4', '2026-12-19');
  await screen.findByText('51.4 kg');
  expect(await db.bodyweight.count()).toBe(1);
});

test('shows the change since the first entry', async () => {
  await db.bodyweight.bulkAdd([
    { date: '2026-12-01', weightKg: 51 },
    { date: '2026-12-15', weightKg: 52.4 },
  ]);
  render(<App />);
  expect(await screen.findByText(/\+1\.4 kg/)).toBeInTheDocument();
});
