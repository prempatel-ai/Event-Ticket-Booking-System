import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../../auth/AuthProvider.jsx';
import { writeSession } from '../../auth/sessionStorage.js';
import { ClockProvider } from '../../lib/clock.js';
import { installFetchStub } from '../../test/fetchStub.js';
import { BookingsPage } from './BookingsPage.jsx';

const BOOKING_CONFIRMED = {
  id: 31,
  reference: 'EVT-8F3K2A',
  event: { id: 7, code: 'CON-7', name: 'Neon Harbour Live', venue: 'Riverside Arena', starts_at: '2027-02-01T19:30:00Z' },
  tickets: 2,
  unit_price: '500.00',
  total_price: '1000.00',
  status: 'confirmed',
  booked_at: '2027-01-15T12:00:00Z',
  cancelled_at: null,
  can_cancel: true,
};

function renderBookings() {
  writeSession({
    access: 'acc',
    refresh: 'ref',
    user: { id: 1, name: 'Asha', email: 'a@x.com', is_staff: false },
  });
  return render(
    <MemoryRouter>
      <ClockProvider now={new Date('2027-01-15T12:00:00Z')}>
        <AuthProvider>
          <BookingsPage />
        </AuthProvider>
      </ClockProvider>
    </MemoryRouter>
  );
}

describe('BookingsPage', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('lists bookings and cancels a booking via confirmation modal', async () => {
    const user = userEvent.setup();
    let cancelled = false;
    installFetchStub((url, init) => {
      if (url === '/api/bookings/me') {
        return {
          body: [cancelled ? { ...BOOKING_CONFIRMED, status: 'cancelled', can_cancel: false } : BOOKING_CONFIRMED],
        };
      }
      if (url === '/api/bookings/31/cancel' && init.method === 'POST') {
        cancelled = true;
        return { body: { ...BOOKING_CONFIRMED, status: 'cancelled', can_cancel: false } };
      }
      return { status: 404, body: {} };
    });

    renderBookings();
    await waitFor(() => expect(screen.getByText('EVT-8F3K2A')).toBeInTheDocument());
    await user.click(screen.getByRole('button', { name: 'Booking options' }));
    await user.click(screen.getByRole('menuitem', { name: 'Cancel booking' }));
    await user.selectOptions(screen.getByLabelText('Reason for cancellation'), 'plans');
    await user.click(screen.getByRole('checkbox'));
    await user.click(screen.getByRole('button', { name: 'Confirm cancel' }));
    await waitFor(() => expect(screen.getByText('Cancelled', { selector: 'span' })).toBeInTheDocument());
  });

  it('shows empty state when user has no bookings', async () => {
    installFetchStub(() => ({ body: [] }));
    renderBookings();
    await waitFor(() => expect(screen.getByText('No bookings yet.')).toBeInTheDocument());
  });
});
