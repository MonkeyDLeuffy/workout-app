import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import App from './App';

test('renders the app heading', async () => {
  render(<App />);
  expect(await screen.findByRole('heading', { name: /workout/i })).toBeInTheDocument();
});
