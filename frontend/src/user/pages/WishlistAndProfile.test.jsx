import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../../auth/AuthProvider.jsx';
import { writeSession } from '../../auth/sessionStorage.js';
import { ClockProvider } from '../../lib/clock.js';
import { installFetchStub } from '../../test/fetchStub.js';
import { HomePage } from './HomePage.jsx';
import { ProfilePage } from './ProfilePage.jsx';
import { WishlistPage } from './WishlistPage.jsx';

const EVENTS = [
  {
    id: 10,
    code: 'CON-10',
    name: 'Jazz Under Stars',
    description: '',
    venue: 'Blue Note',
    street_address: '',
    city: 'Mumbai',
    state: 'MH',
    category: 'concert',
    starts_at: '2027-02-01T19:30:00Z',
    ticket_price: '799.00',
    seats_available: 40,
    has_started: false,
    is_sold_out: false,
  },
];

function signIn() {
  writeSession({
    access: 'acc',
    refresh: 'ref',
    user: { id: 5, name: 'Prem Patel', email: 'prempatel7740@gmail.com', is_staff: false },
  });
}

describe('Wishlist and Profile', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('redirects anonymous users to /login when clicking wishlist heart', async () => {
    const user = userEvent.setup();
    installFetchStub(() => ({ body: EVENTS }));

    render(
      <MemoryRouter initialEntries={['/']}>
        <ClockProvider now={new Date('2027-01-15T12:00:00Z')}>
          <AuthProvider>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/login" element={<div>Login Page</div>} />
            </Routes>
          </AuthProvider>
        </ClockProvider>
      </MemoryRouter>
    );

    await waitFor(() => expect(screen.getAllByText('Jazz Under Stars').length).toBeGreaterThanOrEqual(1));
    await user.click(screen.getByRole('button', { name: 'Save Jazz Under Stars to wishlist' }));
    await waitFor(() => expect(screen.getByText('Login Page')).toBeInTheDocument());
  });

  it('toggles wishlist heart on EventCard and shows Profile & Wishlist in AccountMenu', async () => {
    const user = userEvent.setup();
    signIn();
    installFetchStub(() => ({ body: EVENTS }));

    render(
      <MemoryRouter initialEntries={['/']}>
        <ClockProvider now={new Date('2027-01-15T12:00:00Z')}>
          <AuthProvider>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/wishlist" element={<WishlistPage />} />
              <Route path="/profile" element={<ProfilePage />} />
            </Routes>
          </AuthProvider>
        </ClockProvider>
      </MemoryRouter>
    );

    await waitFor(() => expect(screen.getAllByText('Jazz Under Stars').length).toBeGreaterThanOrEqual(1));
    await user.click(screen.getByRole('button', { name: 'Save Jazz Under Stars to wishlist' }));
    expect(screen.getByRole('button', { name: 'Remove Jazz Under Stars from wishlist' })).toHaveAttribute('aria-pressed', 'true');

    await user.click(screen.getAllByRole('button', { name: 'Account menu' })[0]);
    expect(screen.getByRole('menuitem', { name: 'Profile' })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'Wishlist (1)' })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'My bookings' })).toBeInTheDocument();

    await user.click(screen.getByRole('menuitem', { name: 'Wishlist (1)' }));
    await waitFor(() => expect(screen.getByRole('heading', { level: 1, name: 'Wishlist' })).toBeInTheDocument());
    expect(screen.getByText('Jazz Under Stars')).toBeInTheDocument();
  });

  it('renders ProfilePage with user details, stats, and recent bookings', async () => {
    signIn();
    installFetchStub((url) => {
      if (url === '/api/bookings/me') {
        return {
          body: [
            {
              id: 31,
              reference: 'EVT-9A2B1C',
              event: { id: 10, code: 'CON-10', name: 'Jazz Under Stars', venue: 'Blue Note', starts_at: '2027-02-01T19:30:00Z' },
              tickets: 2,
              unit_price: '799.00',
              total_price: '1598.00',
              status: 'confirmed',
              booked_at: '2027-01-15T12:00:00Z',
              cancelled_at: null,
              can_cancel: true,
            },
          ],
        };
      }
      return { body: EVENTS };
    });

    render(
      <MemoryRouter initialEntries={['/profile']}>
        <ClockProvider now={new Date('2027-01-15T12:00:00Z')}>
          <AuthProvider>
            <ProfilePage />
          </AuthProvider>
        </ClockProvider>
      </MemoryRouter>
    );

    expect(screen.getByRole('heading', { level: 1, name: 'Profile' })).toBeInTheDocument();
    expect(screen.getAllByText('Prem Patel').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('prempatel7740@gmail.com').length).toBeGreaterThanOrEqual(1);
    await waitFor(() => expect(screen.getAllByText('Jazz Under Stars').length).toBeGreaterThanOrEqual(1));
    expect(screen.getByText('Upcoming bookings')).toBeInTheDocument();
    expect(screen.getByText('Account & preferences')).toBeInTheDocument();
  });
});
