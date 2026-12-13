import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, test } from 'vitest';
import { ToastProvider } from '../../ui/index.js';
import { ActivityPage } from './ActivityPage.jsx';

function renderActivity() {
  return render(
    <ToastProvider>
      <MemoryRouter>
        <ActivityPage />
      </MemoryRouter>
    </ToastProvider>
  );
}

describe('ActivityPage', () => {
  test('renders summary stats, activity feed, type filter, and search', async () => {
    const user = userEvent.setup();
    renderActivity();
    expect(screen.getByRole('status', { name: 'Loading activity…' })).toBeInTheDocument();
    expect(await screen.findByText('Bookings today')).toBeInTheDocument();
    expect(screen.getByText('Asha Kapoor')).toBeInTheDocument();

    await user.click(screen.getByRole('radio', { name: 'Bookings' }));
    expect(screen.getByText('Asha Kapoor')).toBeInTheDocument();

    await user.type(screen.getByLabelText('Search activity'), 'zzzz-nonexistent');
    expect(screen.getByText('No activity matches your filters.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(screen.getByText('Asha Kapoor')).toBeInTheDocument();
  });
});
