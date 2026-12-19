import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, test, vi } from 'vitest';
import App from '../App';
import { ensureSeeded, resetDb } from '../db/db';

beforeEach(async () => {
  await resetDb();
  await ensureSeeded();
  localStorage.clear();
  window.location.hash = '#/settings';
  URL.createObjectURL = vi.fn(() => 'blob:x');
  URL.revokeObjectURL = vi.fn();
});

test('nudges to back up when never done, and records the export', async () => {
  render(<App />);
  expect(await screen.findByText(/never backed up/i)).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Export backup' }));
  expect(await screen.findByText(/last backup: today/i)).toBeInTheDocument();
});

test('importing a bad file shows an error', async () => {
  render(<App />);
  const input = await screen.findByLabelText('Import backup');
  const file = new File(['{"hello":1}'], 'bad.json', { type: 'application/json' });
  vi.spyOn(window, 'confirm').mockReturnValue(true);
  await userEvent.upload(input, file);
  expect(await screen.findByRole('alert')).toHaveTextContent('Not a workout backup');
});
