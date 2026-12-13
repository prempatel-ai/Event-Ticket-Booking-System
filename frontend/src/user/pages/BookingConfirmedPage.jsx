import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { useNow } from '../../lib/clock.js';
import { formatEventDate, formatPrice } from '../../lib/format.js';
import { useAsync } from '../../lib/useAsync.js';
import { Badge, Button, Card, ErrorBanner, InlineLoading, PageTitle } from '../../ui/index.js';
import { listMyBookings } from '../api/userApi.js';
import { UserLayout } from '../layout/UserLayout.jsx';

function ConfirmedDetails({ booking }) {
  const navigate = useNavigate();
  const now = useNow();
  const { day, time } = formatEventDate(booking.event.startsAt, now);
  const total = booking.totalPrice === 0 ? 'Free' : formatPrice(booking.totalPrice);

  return (
    <Card className="p-6 space-y-5 max-w-xl">
      <div className="flex items-center justify-between gap-2">
        <Badge tone={booking.status === 'cancelled' ? 'no' : 'ok'}>
          {booking.status === 'cancelled' ? 'Cancelled' : 'Confirmed'}
        </Badge>
        <span className="text-14 font-bold text-ink tabular-nums">{booking.reference}</span>
      </div>
      <div>
        <h2 className="text-18 font-semibold text-ink">{booking.event.name}</h2>
        <p className="mt-1 text-13 text-muted tabular-nums">
          {day} · {time} · {booking.event.venue}
        </p>
      </div>
      <div className="flex items-center justify-between border-t border-line pt-4 text-14">
        <span className="text-muted">{booking.tickets} ticket(s)</span>
        <span className="font-semibold text-ink tabular-nums">{total}</span>
      </div>
      <div className="flex flex-wrap gap-3 border-t border-line pt-4">
        <Button variant="primary" onClick={() => navigate('/bookings')}>
          View my bookings
        </Button>
        <Button variant="ghost" onClick={() => navigate('/')}>
          Browse events
        </Button>
      </div>
    </Card>
  );
}

/** Confirmation view after booking, with fallback fetch on page reload. */
export function BookingConfirmedPage() {
  const { id } = useParams();
  const { state } = useLocation();
  const stateBooking = state?.booking;
  const { data, loading, error, reload } = useAsync(
    () => (stateBooking ? Promise.resolve(stateBooking) : listMyBookings().then((rows) => rows.find((r) => String(r.id) === String(id)) || null)),
    [id]
  );

  return (
    <UserLayout>
      <div className="space-y-4">
        <PageTitle>Booking confirmed</PageTitle>
        {loading && <InlineLoading label="Loading booking…" />}
        {error && <ErrorBanner message={error.message || 'Could not load booking.'} onRetry={reload} />}
        {!loading && !error && !data && <ErrorBanner message="Booking not found." />}
        {!loading && !error && data && <ConfirmedDetails booking={data} />}
      </div>
    </UserLayout>
  );
}
