import { Link } from 'react-router-dom';
import { useNow } from '../../lib/clock.js';
import { formatEventDate, formatPrice } from '../../lib/format.js';
import { Badge, Card } from '../../ui/index.js';
import { EventImage } from './EventImage.jsx';

/** Restrained typographic event card linking to /events/:id. */
export function EventCard({ event }) {
  const now = useNow();
  const { day, time } = formatEventDate(event.startsAt, now);
  const priceLabel = event.price === 0 ? 'Free' : formatPrice(event.price);
  const unavailable = event.hasStarted || event.isSoldOut || event.seatsAvailable === 0;

  return (
    <Link to={`/events/${event.id}`} className="block no-underline group">
      <Card className="h-full flex flex-col justify-between p-4 transition-colors group-hover:border-line-strong">
        <div className="space-y-3">
          <EventImage event={event} compact />
          <div className="flex items-center justify-between gap-2 text-12 text-muted">
            <span className="tabular-nums">
              {day} · {time}
            </span>
            {unavailable && <Badge tone={event.isSoldOut ? 'no' : 'ps'}>{event.isSoldOut ? 'Sold out' : 'Started'}</Badge>}
          </div>
          <div>
            <h3 className="text-16 font-semibold text-ink group-hover:text-brand line-clamp-2">{event.name}</h3>
            <p className="mt-1 text-13 text-muted truncate">
              {event.venue}
              {event.city ? ` · ${event.city}` : ''}
            </p>
          </div>
        </div>
        <div className="mt-4 flex items-center justify-between border-t border-line pt-3 text-13">
          <span className="font-semibold text-ink tabular-nums">{priceLabel}</span>
          <span className="text-12 text-muted tabular-nums">
            {unavailable ? 'Unavailable' : `${event.seatsAvailable} left`}
          </span>
        </div>
      </Card>
    </Link>
  );
}
