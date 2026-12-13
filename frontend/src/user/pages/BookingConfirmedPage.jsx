import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { useNow } from '../../lib/clock.js';
import { formatEventDate, formatPrice } from '../../lib/format.js';
import { useAsync } from '../../lib/useAsync.js';
import { Badge, Button, Card, ErrorBanner, InlineLoading, PageTitle, SectionTitle } from '../../ui/index.js';
import { listMyBookings } from '../api/userApi.js';
import { UserLayout } from '../layout/UserLayout.jsx';

function ConfirmedDetails({ booking }) {
  const navigate = useNavigate();
  const now = useNow();
  const { day, time } = formatEventDate(booking.event.startsAt, now);
  const total = booking.totalPrice === 0 ? 'Free' : formatPrice(booking.totalPrice);

  return (
    <div className="grid grid-cols-1 gap-10 lg:grid-cols-3 items-start">
      <Card className="p-6 rounded-16 space-y-4 lg:col-span-2">
        <div className="flex items-center justify-between gap-2">
          <Badge tone={booking.status === 'cancelled' ? 'no' : 'ok'}>
            {booking.status === 'cancelled' ? 'Cancelled' : 'Confirmed'}
          </Badge>
          <span className="text-15 font-bold text-ink tabular-nums">{booking.reference}</span>
        </div>
        <div>
          <h2 className="m-0 text-20 font-semibold text-ink">{booking.event.name}</h2>
          <p className="mt-1 text-14 text-muted tabular-nums">{day}, {time} · {booking.event.venue}</p>
        </div>
        <div className="flex items-center justify-between border-t border-line pt-4 text-14">
          <span className="text-muted">Tickets</span>
          <span className="font-semibold text-ink tabular-nums">{booking.tickets}</span>
        </div>
        <div className="flex items-center justify-between border-t border-line pt-4 text-15">
          <span className="text-muted">Total</span>
          <span className="font-semibold text-ink tabular-nums">{total}</span>
        </div>
      </Card>
      <Card className="p-6 rounded-16 shadow-seg space-y-3">
        <SectionTitle>Manage booking</SectionTitle>
        <Button variant="primary" className="w-full min-h-12" onClick={() => navigate('/bookings')}>View my bookings</Button>
        <Button variant="ghost" className="w-full min-h-12" onClick={() => navigate('/')}>Browse events</Button>
      </Card>
    </div>
  );
}

/** AirTicket-inspired confirmation view with fallback fetch on page reload. */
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
      <div className="mx-auto max-w-[1120px] space-y-5">
        <PageTitle className="text-30">Booking confirmed</PageTitle>
        {loading && <InlineLoading label="Loading booking…" />}
        {error && <ErrorBanner message={error.message || 'Could not load booking.'} onRetry={reload} />}
        {!loading && !error && !data && <ErrorBanner message="Booking not found." />}
        {!loading && !error && data && <ConfirmedDetails booking={data} />}
      </div>
    </UserLayout>
  );
}
