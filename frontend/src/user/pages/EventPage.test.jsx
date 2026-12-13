import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../../auth/AuthProvider.jsx';
import { writeSession } from '../../auth/sessionStorage.js';
import { ClockProvider } from '../../lib/clock.js';
import { installFetchStub } from '../../test/fetchStub.js';
import { EventPage } from './EventPage.jsx';

const DETAIL_PAYLOAD = {
  id: 7,
  code: 'CON-7',
  name: 'Neon Harbour Live',
  description: 'Three live bands on the waterfront.',
  venue: 'Riverside Arena',
  street_address: '14 Marine Drive',
  city: 'Mumbai',
  state: 'Maharashtra',
  category: 'concert',
  starts_at: '2027-02-01T19:30:00Z',
  ticket_price: '899.00',
  seats_available: 12,
  has_started: false,
  is_sold_out: false,
  lineup: [
    { id: 1, name: 'The Harbour Project', role: 'headliner', short_description: 'Indie synth.', sort_order: 0 },
  ],
};

function LocationEcho() {
  const loc = useLocation();
  return <div data-testid="dest">{`${loc.pathname}${loc.search}`}</div>;
}

function renderEventPage() {
  return render(
    <MemoryRouter initialEntries={['/events/7']}>
      <ClockProvider now={new Date('2027-01-15T12:00:00Z')}>
        <AuthProvider>
          <Routes>
            <Route path="/events/:id" element={<EventPage />} />
            <Route path="/login" element={<LocationEcho />} />
            <Route path="/checkout/:id" element={<LocationEcho />} />
          </Routes>
        </AuthProvider>
      </ClockProvider>
    </MemoryRouter>
  );
}

describe('EventPage', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('renders description, lineup, and venue, and routes anonymous Book click to /login?next=...', async () => {
    const user = userEvent.setup();
    installFetchStub(() => ({ body: DETAIL_PAYLOAD }));
    renderEventPage();
    await waitFor(() => expect(screen.getByText('Neon Harbour Live')).toBeInTheDocument());
    expect(screen.getByText('About the concert')).toBeInTheDocument();
    expect(screen.getByText('Three live bands on the waterfront.')).toBeInTheDocument();
    expect(screen.getByText('Artists')).toBeInTheDocument();
    expect(screen.getByText('The Harbour Project')).toBeInTheDocument();
    expect(screen.getByText('Headliner')).toBeInTheDocument();
    expect(screen.getByText('Venue layout')).toBeInTheDocument();
    expect(screen.queryByText('Where you’ll be')).not.toBeInTheDocument();
    expect(screen.getAllByText(/Riverside Arena/).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Filling fast')).toBeInTheDocument();
    expect(screen.queryByText(/seats left/i)).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Book tickets' }));
    expect(screen.getByTestId('dest')).toHaveTextContent('/login?next=%2Fcheckout%2F7%3Ftickets%3D1');
  });

  it('routes authenticated Book click directly to /checkout/:id?tickets=...', async () => {
    const user = userEvent.setup();
    writeSession({
      access: 'acc',
      refresh: 'ref',
      user: { id: 1, name: 'Asha', email: 'a@x.com', is_staff: false },
    });
    installFetchStub(() => ({ body: DETAIL_PAYLOAD }));
    renderEventPage();
    await waitFor(() => expect(screen.getByText('Neon Harbour Live')).toBeInTheDocument());

    await user.click(screen.getByRole('button', { name: 'Book tickets' }));
    expect(screen.getByTestId('dest')).toHaveTextContent('/checkout/7?tickets=1');
  });
});
