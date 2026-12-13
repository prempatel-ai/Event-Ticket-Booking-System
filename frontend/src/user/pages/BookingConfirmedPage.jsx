import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { useNow } from '../../lib/clock.js';
import { formatEventDate, formatPrice } from '../../lib/format.js';
import { useAsync } from '../../lib/useAsync.js';
import { Badge, Button, Card, ErrorBanner, PageTitle, SectionTitle } from '../../ui/index.js';
import { listMyBookings } from '../api/userApi.js';
import { EventImage } from '../components/EventImage.jsx';
import { TicketSkeleton } from '../components/skeletons/TicketSkeleton.jsx';
import { UserLayout } from '../layout/UserLayout.jsx';

function TicketPassCard({ booking, day, time, total }) {
  return (
    <Card className="p-6 rounded-16 space-y-5 lg:col-span-2">
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-3 items-center">
        <div className="sm:col-span-2 space-y-4">
          <EventImage event={booking.event} compact />
          <div className="flex items-center justify-between gap-2">
            <Badge tone={booking.status === 'cancelled' ? 'no' : 'ok'}>
              {booking.status === 'cancelled' ? 'Cancelled' : 'Confirmed'}
            </Badge>
            <span className="text-14 font-bold text-ink tabular-nums">{booking.reference}</span>
          </div>
          <div>
            <h2 className="m-0 text-20 font-semibold text-ink">{booking.event.name}</h2>
            <p className="mt-1 text-14 text-muted tabular-nums">{day}, {time} · {booking.event.venue}</p>
          </div>
          <div className="flex items-center justify-between border-t border-line pt-3 text-14">
            <span className="text-muted">Tickets</span>
            <span className="font-semibold text-ink tabular-nums">{booking.tickets}</span>
          </div>
          <div className="flex items-center justify-between border-t border-line pt-3 text-15">
            <span className="text-muted">Paid</span>
            <span className="font-bold text-ink tabular-nums">{total}</span>
          </div>
        </div>
        <div className="flex flex-col items-center justify-center gap-2.5 text-center">
          <div className="flex h-40 w-40 flex-col items-center justify-center rounded-12 border-2 border-dashed border-ink bg-canvas-alt p-3">
            <span className="text-12 font-semibold uppercase tracking-wider text-muted">Entry pass</span>
            <span className="mt-1 text-15 font-bold text-ink tabular-nums">{booking.reference}</span>
          </div>
          <span className="text-13 text-muted">Show at the entrance</span>
        </div>
      </div>
    </Card>
  );
}

function ConfirmedDetails({ booking }) {
  const navigate = useNavigate();
  const now = useNow();
  const { day, time } = formatEventDate(booking.event.startsAt, now);
  const total = booking.totalPrice === 0 ? 'Free' : formatPrice(booking.totalPrice);

  return (
    <div className="grid grid-cols-1 gap-10 lg:grid-cols-3 items-start">
      <TicketPassCard booking={booking} day={day} time={time} total={total} />
      <Card className="p-6 rounded-16 shadow-seg space-y-3">
        <SectionTitle>Manage booking</SectionTitle>
        <Button variant="primary" className="w-full min-h-12" onClick={() => navigate('/bookings')}>View my bookings</Button>
        <Button variant="ghost" className="w-full min-h-12" onClick={() => navigate('/')}>Browse events</Button>
      </Card>
    </div>
  );
}

/** AirTicket confirmation view with skeleton loader and fallback fetch on page reload. */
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
        {loading && <TicketSkeleton />}
        {error && <ErrorBanner message={error.message || 'Could not load booking.'} onRetry={reload} />}
        {!loading && !error && !data && <ErrorBanner message="Booking not found." />}
        {!loading && !error && data && <ConfirmedDetails booking={data} />}
      </div>
    </UserLayout>
  );
}
