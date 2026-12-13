import { Link } from 'react-router-dom';
import { useNow } from '../../lib/clock.js';
import { formatEventDate, formatPrice } from '../../lib/format.js';
import { Badge, Button, Card } from '../../ui/index.js';

/** Booking summary card for BookingsPage. */
export function BookingCard({ booking, onRequestCancel }) {
  const now = useNow();
  const { day, time } = formatEventDate(booking.event.startsAt, now);
  const total = booking.totalPrice === 0 ? 'Free' : formatPrice(booking.totalPrice);
  const cancelled = booking.status === 'cancelled';

  return (
    <Card className="p-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={cancelled ? 'no' : 'ok'}>{cancelled ? 'Cancelled' : 'Confirmed'}</Badge>
          <span className="text-12 font-semibold text-muted tabular-nums">{booking.reference}</span>
        </div>
        <Link to={`/events/${booking.event.id}`} className="block text-16 font-semibold text-ink no-underline hover:text-brand">
          {booking.event.name}
        </Link>
        <div className="text-13 text-muted tabular-nums">
          {day} · {time} · {booking.event.venue}
        </div>
      </div>
      <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
        <div className="text-right">
          <div className="text-16 font-semibold text-ink tabular-nums">{total}</div>
          <div className="text-12 text-muted tabular-nums">{booking.tickets} ticket(s)</div>
        </div>
        {booking.canCancel && (
          <Button variant="ghost" size="sm" onClick={() => onRequestCancel(booking)}>
            Cancel booking
          </Button>
        )}
      </div>
    </Card>
  );
}
