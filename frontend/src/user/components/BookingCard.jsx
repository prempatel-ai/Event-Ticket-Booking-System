import { Link } from 'react-router-dom';
import { useNow } from '../../lib/clock.js';
import { formatEventDate, formatPrice } from '../../lib/format.js';
import { Badge, Button, Card } from '../../ui/index.js';

/** AirBookings horizontal booking summary card. */
export function BookingCard({ booking, onRequestCancel }) {
  const now = useNow();
  const { day, time } = formatEventDate(booking.event.startsAt, now);
  const total = booking.totalPrice === 0 ? 'Free' : formatPrice(booking.totalPrice);
  const cancelled = booking.status === 'cancelled';

  return (
    <Card className="p-5 rounded-16 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={cancelled ? 'no' : 'ok'}>{cancelled ? 'Cancelled' : 'Confirmed'}</Badge>
          <span className="text-13 font-semibold text-muted tabular-nums">{booking.reference}</span>
        </div>
        <Link to={`/events/${booking.event.id}`} className="block text-18 font-semibold text-ink no-underline hover:text-brand">
          {booking.event.name}
        </Link>
        <div className="text-14 text-muted tabular-nums">
          {day}, {time} at {booking.event.venue}
        </div>
        <div className="text-13 text-muted tabular-nums">
          {booking.tickets} ticket(s) · {total}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2.5">
        <Link to={`/bookings/${booking.id}`} className="inline-flex min-h-10 items-center justify-center rounded-8 bg-brand px-4 text-14 font-semibold text-surface no-underline hover:bg-brand-ink">
          Show ticket
        </Link>
        {booking.canCancel && (
          <Button variant="ghost" size="sm" onClick={() => onRequestCancel(booking)}>
            Cancel booking
          </Button>
        )}
      </div>
    </Card>
  );
}
