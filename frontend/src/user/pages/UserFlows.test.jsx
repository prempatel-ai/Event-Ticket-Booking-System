import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, test } from 'vitest';
import { ToastProvider } from '../../ui/index.js';
import { resetUserStore } from '../api/userApi.js';
import { MovieSeatsPage } from './MovieSeatsPage.jsx';
import { UserBookingsPage } from './UserBookingsPage.jsx';
import { UserProfilePage } from './UserProfilePage.jsx';

function renderFlow(initialEntries) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <ToastProvider>
        <Routes>
          <Route path="/events/:id/seats" element={<MovieSeatsPage />} />
          <Route path="/bookings" element={<UserBookingsPage />} />
          <Route path="/profile" element={<UserProfilePage />} />
        </Routes>
      </ToastProvider>
    </MemoryRouter>
  );
}

describe('MovieSeatsPage, UserBookingsPage, and UserProfilePage', () => {
  beforeEach(() => {
    resetUserStore();
  });

  test('MovieSeatsPage selects seats, updates total, and confirms booking', async () => {
    const user = userEvent.setup();
    renderFlow(['/events/evt-movie-1/seats']);

    expect(await screen.findByRole('heading', { name: 'Neon Harbor' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /11:00 AM/i }));
    await user.click(await screen.findByRole('button', { name: 'Select Seats' }));

    await user.click(await screen.findByRole('button', { name: 'Seat A1' }));
    await user.click(screen.getByRole('button', { name: 'Seat A2' }));

    expect(screen.getByText('A1, A2')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Pay ₹900/i }));
    const payButtons = await screen.findAllByRole('button', { name: /Pay ₹900/i });
    await user.click(payButtons[payButtons.length - 1]);
    expect(await screen.findByRole('status')).toHaveTextContent('Booked 2 seats for Neon Harbor');
    expect(await screen.findByRole('heading', { name: 'My Bookings' })).toBeInTheDocument();
  });

  test('UserBookingsPage filters by status and cancels an upcoming booking', async () => {
    const user = userEvent.setup();
    renderFlow(['/bookings']);

    expect(await screen.findByText('EVT-8F3K2A')).toBeInTheDocument();
    const card = screen.getByText('EVT-8F3K2A').closest('article');
    await user.click(within(card).getByRole('button', { name: 'Cancel booking' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Booking cancelled');
    await user.click(screen.getByRole('button', { name: 'Cancelled' }));
    expect(screen.getByText('EVT-8F3K2A')).toBeInTheDocument();
  });

  test('UserProfilePage updates profile details and shows toast', async () => {
    const user = userEvent.setup();
    renderFlow(['/profile']);

    const nameInput = await screen.findByLabelText('Full name');
    expect(nameInput).toHaveValue('Asha Kapoor');

    await user.clear(nameInput);
    await user.type(nameInput, 'Asha K.');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(await screen.findByRole('status')).toHaveTextContent('Profile updated');
  });
});
