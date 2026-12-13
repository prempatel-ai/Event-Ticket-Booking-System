import { Link } from 'react-router-dom';
import { useNow } from '../../lib/clock.js';
import { formatEventDate, formatPrice } from '../../lib/format.js';
import { EventImage } from './EventImage.jsx';

/** Clean AirHome-style event card with square poster tile and 4 scannable text lines. */
export function EventCard({ event }) {
  const now = useNow();
  const { day, time } = formatEventDate(event.startsAt, now);
  const priceLabel = event.price === 0 ? 'Free' : formatPrice(event.price);
  const unavailable = event.hasStarted || event.isSoldOut || event.seatsAvailable === 0;
  const statusOrPrice = unavailable ? (event.isSoldOut ? 'Sold out' : 'Started') : priceLabel;

  return (
    <Link to={`/events/${event.id}`} className="block no-underline group min-w-0">
      <EventImage event={event} square />
      <div className="mt-3 space-y-0.5 text-14 leading-snug">
        <h3 className="m-0 text-15 font-semibold text-ink group-hover:text-brand truncate">{event.name}</h3>
        <p className="m-0 text-muted truncate">
          {event.venue}
          {event.city ? `, ${event.city}` : ''}
        </p>
        <p className="m-0 text-muted tabular-nums">
          {day}, {time}
        </p>
        <p className="m-0 pt-1 font-semibold text-ink tabular-nums">{statusOrPrice}</p>
      </div>
    </Link>
  );
}
