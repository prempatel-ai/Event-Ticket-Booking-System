import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../../auth/AuthProvider.jsx';
import { writeSession } from '../../auth/sessionStorage.js';
import { ClockProvider } from '../../lib/clock.js';
import { installFetchStub } from '../../test/fetchStub.js';
import { BookingConfirmedPage } from './BookingConfirmedPage.jsx';
import { CheckoutPage } from './CheckoutPage.jsx';

const EVENT_PAYLOAD = {
  id: 7,
  code: 'CON-7',
  name: 'Neon Harbour Live',
  description: '',
  venue: 'Riverside Arena',
  street_address: '',
  city: 'Mumbai',
  state: 'Maharashtra',
  category: 'concert',
  starts_at: '2027-02-01T19:30:00Z',
  ticket_price: '500.00',
  seats_available: 10,
  has_started: false,
  is_sold_out: false,
  lineup: [],
};

const BOOKING_PAYLOAD = {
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

function renderCheckout(initial = '/checkout/7?tickets=2') {
  writeSession({
    access: 'acc',
    refresh: 'ref',
    user: { id: 1, name: 'Asha', email: 'a@x.com', is_staff: false },
  });
  return render(
    <MemoryRouter initialEntries={[initial]}>
      <ClockProvider now={new Date('2027-01-15T12:00:00Z')}>
        <AuthProvider>
          <Routes>
            <Route path="/checkout/:id" element={<CheckoutPage />} />
            <Route path="/bookings/:id" element={<BookingConfirmedPage />} />
          </Routes>
        </AuthProvider>
      </ClockProvider>
    </MemoryRouter>
  );
}

describe('CheckoutPage and BookingConfirmedPage', () => {
  beforeEach(() => {
    delete window.Razorpay;
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('submits paid booking through Select -> Review -> Razorpay -> Verify and displays EVT reference on AirTicket page', async () => {
    const user = userEvent.setup();
    window.Razorpay = function MockRazorpay(opts) {
      this.open = () => opts.handler({
        razorpay_order_id: opts.order_id,
        razorpay_payment_id: 'pay_test_123',
        razorpay_signature: 'sig_test_123',
      });
    };
    installFetchStub((url, init) => {
      if (url === '/api/events/7' && init.method === 'GET') return { body: EVENT_PAYLOAD };
      if (url === '/api/events/7/payment/order' && init.method === 'POST') {
        return { body: { keyId: 'rzp_test_1', orderId: 'order_1', amount: 100000, currency: 'INR' } };
      }
      if (url === '/api/events/7/payment/verify' && init.method === 'POST') return { status: 201, body: BOOKING_PAYLOAD };
      return { status: 404, body: {} };
    });

    renderCheckout();
    await waitFor(() => expect(screen.getByText('Neon Harbour Live')).toBeInTheDocument());
    expect(screen.getByText('Choose your zone')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Review booking' }));
    expect(screen.getByText('Review your booking')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Pay & confirm' }));
    await waitFor(() => expect(screen.getAllByText('EVT-8F3K2A').length).toBeGreaterThanOrEqual(1));
    expect(screen.getByText('Booking confirmed')).toBeInTheDocument();
  });

  it('books free events directly without opening Razorpay', async () => {
    const user = userEvent.setup();
    installFetchStub((url, init) => {
      if (url === '/api/events/7' && init.method === 'GET') {
        return { body: { ...EVENT_PAYLOAD, ticket_price: '0.00' } };
      }
      if (url === '/api/events/7/book' && init.method === 'POST') {
        return { status: 201, body: { ...BOOKING_PAYLOAD, unit_price: '0.00', total_price: '0.00' } };
      }
      return { status: 404, body: {} };
    });

    renderCheckout();
    await waitFor(() => expect(screen.getByText('Neon Harbour Live')).toBeInTheDocument());
    await user.click(screen.getByRole('button', { name: 'Review booking' }));
    await user.click(screen.getByRole('button', { name: 'Confirm booking' }));
    await waitFor(() => expect(screen.getAllByText('EVT-8F3K2A').length).toBeGreaterThanOrEqual(1));
  });

  it('shows 409 conflict message when seats are exhausted', async () => {
    const user = userEvent.setup();
    installFetchStub((url, init) => {
      if (url === '/api/events/7' && init.method === 'GET') return { body: EVENT_PAYLOAD };
      return { status: 409, body: { error: { code: 'not_enough_seats', message: 'Not enough seats available.' } } };
    });

    renderCheckout();
    await waitFor(() => expect(screen.getByText('Neon Harbour Live')).toBeInTheDocument());
    await user.click(screen.getByRole('button', { name: 'Review booking' }));
    await user.click(screen.getByRole('button', { name: 'Pay & confirm' }));
    await waitFor(() => expect(screen.getByText('Not enough seats available.')).toBeInTheDocument());
  });

  it('renders category-specific selectors for movie and comedy', async () => {
    installFetchStub((url) => {
      if (url === '/api/events/7') return { body: { ...EVENT_PAYLOAD, category: 'movie', name: 'Indie Film' } };
      return { body: [] };
    });
    const { unmount } = renderCheckout();
    await waitFor(() => expect(screen.getByText('How many seats?')).toBeInTheDocument());
    expect(screen.getByText('All eyes this way')).toBeInTheDocument();
    unmount();

    installFetchStub((url) => {
      if (url === '/api/events/7') return { body: { ...EVENT_PAYLOAD, category: 'comedy', name: 'Stand-Up' } };
      return { body: [] };
    });
    renderCheckout();
    await waitFor(() => expect(screen.getByText('Comic')).toBeInTheDocument());
    expect(screen.getByRole('button', { name: 'Table 1' })).toBeInTheDocument();
  });
});
