import { Link } from 'react-router-dom';
import { apiUrl } from '../../api/http.js';
import { useNow } from '../../lib/clock.js';
import { formatEventDate, formatPrice, initials } from '../../lib/format.js';
import { Badge, Button, Card, Muted, TicketQR } from '../../ui/index.js';

function countdownLabel(startsAt, now, used, cancelled) {
  if (cancelled) return { text: 'Cancelled', tone: 'bg-danger-soft text-danger-ink' };
  if (used) return { text: 'Checked in', tone: 'bg-brand-soft text-brand-ink' };
  const diffMs = new Date(startsAt).getTime() - now.getTime();
  if (diffMs <= 0) return { text: 'Past event', tone: 'bg-chip text-muted' };
  const days = Math.ceil(diffMs / 86400000);
  if (days <= 1) return { text: 'Starts today', tone: 'bg-brand-soft text-brand-ink' };
  return { text: `Starts in ${days} Days`, tone: 'bg-brand-soft text-brand-ink' };
}

function EventThumb({ event }) {
  if (event.coverImageUrl) {
    return (
      <img
        src={apiUrl(event.coverImageUrl)}
        alt={event.name}
        className="w-24 h-28 rounded-12 object-cover shrink-0 border border-solid border-line-soft"
      />
    );
  }
  return (
    <div className="w-24 h-28 rounded-12 bg-brand-soft text-brand-ink grid place-items-center text-20 font-extrabold shrink-0">
      {initials(event.name)}
    </div>
  );
}

/** 4-column AirBookings card with cover thumbnail, details, QR stub, countdown pill, and stacked actions. */
export function BookingCard({ booking, onRequestCancel }) {
  const now = useNow();
  const { day, time } = formatEventDate(booking.event.startsAt, now);
  const total = booking.totalPrice === 0 ? 'Free' : formatPrice(booking.totalPrice);
  const cancelled = booking.status === 'cancelled';
  const used = Boolean(booking.checkedInAt);
  const ci = used ? formatEventDate(booking.checkedInAt, now) : null;
  const pill = countdownLabel(booking.event.startsAt, now, used, cancelled);

  return (
    <Card className="p-5 rounded-16 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex items-start gap-4 min-w-0 flex-1">
        <EventThumb event={booking.event} />
        <div className="space-y-1.5 min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={cancelled ? 'no' : used ? 'ps' : 'ok'}>
              {cancelled ? 'Cancelled' : used ? 'Used' : 'Confirmed'}
            </Badge>
            <span className="text-12 font-semibold text-muted tabular-nums">
              Booking ID: <span className="text-ink">{booking.reference}</span>
            </span>
          </div>
          <Link
            to={`/events/${booking.event.id}`}
            className="block text-18 font-bold text-ink no-underline hover:text-brand truncate"
          >
            {booking.event.name}
          </Link>
          <div className="text-13 text-muted tabular-nums">
            {day}, {time} · At {booking.event.venue}
          </div>
          <div className="text-13 font-medium text-ink tabular-nums">
            {booking.tickets} {booking.tickets === 1 ? 'Ticket' : 'Ticket(s)'} · {total}
          </div>
          {used && ci && (
            <div className="text-12 text-brand font-medium tabular-nums">
              Checked in {ci.day}, {ci.time}{booking.checkedInGate ? ` · ${booking.checkedInGate}` : ''}
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between lg:justify-end gap-5 shrink-0">
        <div className="flex flex-col items-center gap-1">
          <TicketQR value={booking.reference} size={84} used={used || cancelled} className="p-2" />
          <Muted size={11}>{used ? 'Used pass' : 'Scan at venue'}</Muted>
        </div>

        <div className="flex flex-col gap-2 w-40 shrink-0">
          <div className={`rounded-10 px-3 py-1.5 text-center text-12 font-bold ${pill.tone}`}>
            {pill.text}
          </div>
          <Button
            as={Link}
            to={`/bookings/${booking.id}`}
            variant="primary"
            size="sm"
            className="w-full rounded-full no-underline"
          >
            Show ticket
          </Button>
          {booking.canCancel && !used && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onRequestCancel(booking)}
              className="w-full rounded-full hover:!bg-danger-soft hover:!text-danger-deep hover:!border-danger-edge"
            >
              Cancel booking
            </Button>
          )}
        </div>
      </div>
    </Card>
  );
}
