import { Link } from 'react-router-dom';
import { useNow } from '../../lib/clock.js';
import { formatEventDate, formatPrice } from '../../lib/format.js';
import { Badge, Button, Card, TicketQR } from '../../ui/index.js';

/** AirBookings horizontal booking summary card with mini QR pass and check-in timestamp. */
export function BookingCard({ booking, onRequestCancel }) {
  const now = useNow();
  const { day, time } = formatEventDate(booking.event.startsAt, now);
  const total = booking.totalPrice === 0 ? 'Free' : formatPrice(booking.totalPrice);
  const cancelled = booking.status === 'cancelled';
  const used = Boolean(booking.checkedInAt);
  const ci = used ? formatEventDate(booking.checkedInAt, now) : null;

  return (
    <Card className="p-5 rounded-16 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-4 min-w-0">
        <div className="hidden sm:block shrink-0">
          <TicketQR value={booking.reference} size={64} used={used || cancelled} className="p-1.5" />
        </div>
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={cancelled ? 'no' : used ? 'ps' : 'ok'}>
              {cancelled ? 'Cancelled' : used ? 'Used' : 'Confirmed'}
            </Badge>
            <span className="text-13 font-semibold text-muted tabular-nums">{booking.reference}</span>
            {used && ci && (
              <span className="text-12 text-muted tabular-nums">
                Checked in {ci.day}, {ci.time}{booking.checkedInGate ? ` · ${booking.checkedInGate}` : ''}
              </span>
            )}
          </div>
          <Link
            to={`/events/${booking.event.id}`}
            className="block text-18 font-semibold text-ink no-underline hover:text-brand truncate"
          >
            {booking.event.name}
          </Link>
          <div className="text-14 text-muted tabular-nums">
            {day}, {time} at {booking.event.venue}
          </div>
          <div className="text-13 text-muted tabular-nums">
            {booking.tickets} ticket(s) · {total}
          </div>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2 shrink-0">
        <Button as={Link} to={`/bookings/${booking.id}`} variant="primary" size="sm" className="no-underline">
          Show ticket
        </Button>
        {booking.canCancel && !used && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onRequestCancel(booking)}
            className="hover:!bg-danger-soft hover:!text-danger-deep hover:!border-danger-edge"
          >
            Cancel booking
          </Button>
        )}
      </div>
    </Card>
  );
}
