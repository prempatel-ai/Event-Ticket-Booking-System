import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../../../auth/AuthProvider.jsx';
import { writeSession } from '../../../auth/sessionStorage.js';
import { ClockProvider } from '../../../lib/clock.js';
import { installFetchStub } from '../../../test/fetchStub.js';
import { BookingsPage } from '../../pages/BookingsPage.jsx';
import { CheckoutPage } from '../../pages/CheckoutPage.jsx';
import { EventPage } from '../../pages/EventPage.jsx';
import { HomePage } from '../../pages/HomePage.jsx';
import { EventCardSkeleton } from './EventCardSkeleton.jsx';

describe('Page skeletons', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('EventCardSkeleton renders AirHome square tile and text lines', () => {
    const { container } = render(<EventCardSkeleton />);
    expect(container.firstChild.querySelector('.aspect-square')).toBeInTheDocument();
    expect(container.firstChild.querySelector('.rounded-16')).toBeInTheDocument();
  });

  it('HomePage shows skeleton grid on initial load then replaces with cards', async () => {
    let resolveFetch;
    installFetchStub(
      () =>
        new Promise((resolve) => {
          resolveFetch = resolve;
        })
    );
    render(
      <MemoryRouter>
        <ClockProvider now={new Date('2027-01-15T12:00:00Z')}>
          <AuthProvider>
            <HomePage />
          </AuthProvider>
        </ClockProvider>
      </MemoryRouter>
    );
    expect(screen.getByRole('status')).toHaveAttribute('aria-busy', 'true');
    expect(screen.queryByText('Loading events…')).not.toBeInTheDocument();

    resolveFetch({
      body: [
        {
          id: 1,
          code: 'C-1',
          name: 'Show One',
          description: '',
          venue: 'Hall',
          street_address: '',
          city: 'Pune',
          state: 'MH',
          category: 'concert',
          starts_at: '2027-02-01T18:00:00Z',
          ticket_price: '500.00',
          seats_available: 10,
          has_started: false,
          is_sold_out: false,
        },
      ],
    });
    await waitFor(() => expect(screen.getByText('Show One')).toBeInTheDocument());

    const user = userEvent.setup();
    await user.click(screen.getByRole('link', { name: 'Concerts' }));
    expect(screen.getByRole('status')).toHaveAttribute('aria-busy', 'true');
  });

  it('EventPage, BookingsPage, and CheckoutPage show skeletons without loading text', () => {
    writeSession({
      access: 'acc',
      refresh: 'ref',
      user: { id: 1, name: 'Asha', email: 'a@x.com', is_staff: false },
    });
    installFetchStub(() => new Promise(() => {}));

    const { unmount } = render(
      <MemoryRouter initialEntries={['/events/1']}>
        <AuthProvider>
          <Routes>
            <Route path="/events/:id" element={<EventPage />} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    );
    expect(screen.getByRole('status')).toHaveAttribute('aria-busy', 'true');
    unmount();

    const { unmount: unmountB } = render(
      <MemoryRouter initialEntries={['/bookings']}>
        <AuthProvider>
          <BookingsPage />
        </AuthProvider>
      </MemoryRouter>
    );
    expect(screen.getByRole('status')).toHaveAttribute('aria-busy', 'true');
    unmountB();

    render(
      <MemoryRouter initialEntries={['/checkout/1?tickets=1']}>
        <AuthProvider>
          <Routes>
            <Route path="/checkout/:id" element={<CheckoutPage />} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    );
    expect(screen.getByRole('status')).toHaveAttribute('aria-busy', 'true');
  });
});
