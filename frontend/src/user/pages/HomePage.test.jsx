import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../../auth/AuthProvider.jsx';
import { ClockProvider } from '../../lib/clock.js';
import { installFetchStub } from '../../test/fetchStub.js';
import { HomePage } from './HomePage.jsx';

const SAMPLE_EVENTS = [
  {
    id: 1,
    code: 'CON-1',
    name: 'Neon Harbour Live',
    description: 'Outdoor indie concert.',
    venue: 'Riverside Arena',
    street_address: '14 Marine Drive',
    city: 'Mumbai',
    state: 'Maharashtra',
    category: 'concert',
    starts_at: '2027-02-01T19:30:00Z',
    ticket_price: '899.00',
    seats_available: 120,
    has_started: false,
    is_sold_out: false,
  },
  {
    id: 2,
    code: 'CMD-1',
    name: 'Laugh Riot Live',
    description: 'Stand-up showcase.',
    venue: 'Cellar Hall',
    street_address: '12 MG Road',
    city: 'Pune',
    state: 'Maharashtra',
    category: 'comedy',
    starts_at: '2027-02-05T14:30:00Z',
    ticket_price: '499.00',
    seats_available: 0,
    has_started: false,
    is_sold_out: true,
  },
];

function renderHome() {
  return render(
    <MemoryRouter>
      <ClockProvider now={new Date('2027-01-15T12:00:00Z')}>
        <AuthProvider>
          <HomePage />
        </AuthProvider>
      </ClockProvider>
    </MemoryRouter>
  );
}

describe('HomePage', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('loads public events for anonymous visitors and links each card to /events/:id', async () => {
    installFetchStub(() => ({ body: SAMPLE_EVENTS }));
    renderHome();
    await waitFor(() => expect(screen.getAllByText('Neon Harbour Live').length).toBeGreaterThanOrEqual(1));
    expect(screen.getAllByText('Laugh Riot Live').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByRole('heading', { level: 1, name: 'Discover events' })).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: /Neon Harbour Live/i })[0]).toHaveAttribute('href', '/events/1');
  });

  it('shows error banner with retry when API fails and recovers on retry', async () => {
    const user = userEvent.setup();
    let fail = true;
    installFetchStub(() =>
      fail ? { status: 500, body: { error: { code: 'server_error', message: 'Backend down' } } } : { body: SAMPLE_EVENTS }
    );
    renderHome();
    await waitFor(() => expect(screen.getByText('Backend down')).toBeInTheDocument());
    fail = false;
    await user.click(screen.getByRole('button', { name: /Try again/i }));
    await waitFor(() => expect(screen.getAllByText('Neon Harbour Live').length).toBeGreaterThanOrEqual(1));
  });
});
