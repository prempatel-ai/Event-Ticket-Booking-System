import { Link } from 'react-router-dom';
import { useNow } from '../../lib/clock.js';
import { formatEventDate, formatPrice } from '../../lib/format.js';
import { Button } from '../../ui/index.js';
import { useWishlist } from '../model/useWishlist.js';
import { EventImage } from './EventImage.jsx';

/** Clean AirHome-style event card with square poster tile, wishlist heart, and 4 text lines. */
export function EventCard({ event }) {
  const now = useNow();
  const { has, toggle } = useWishlist();
  const saved = has(event.id);
  const { day, time } = formatEventDate(event.startsAt, now);
  const priceLabel = event.price === 0 ? 'Free' : formatPrice(event.price);
  const unavailable = event.hasStarted || event.isSoldOut || event.seatsAvailable === 0;
  const statusOrPrice = unavailable ? (event.isSoldOut ? 'Sold out' : 'Started') : priceLabel;

  const onToggle = (e) => {
    e.preventDefault();
    e.stopPropagation();
    toggle(event.id);
  };

  return (
    <Link to={`/events/${event.id}`} className="block no-underline group min-w-0">
      <div className="relative">
        <EventImage event={event} square />
        <Button
          variant="plain"
          size="sm"
          iconOnly
          icon={saved ? 'heartFilled' : 'heart'}
          aria-label={saved ? `Remove ${event.name} from wishlist` : `Save ${event.name} to wishlist`}
          aria-pressed={saved}
          onClick={onToggle}
          className={`absolute top-3 right-3 h-9 w-9 rounded-full bg-surface shadow-hairline ${saved ? 'text-danger hover:text-danger' : 'text-ink hover:text-brand'}`}
        />
      </div>
      <div className="mt-3 space-y-0.5 text-14 leading-snug">
        <h3 className="m-0 text-15 font-semibold text-ink group-hover:text-brand truncate">{event.name}</h3>
        <p className="m-0 text-muted truncate">{event.venue}{event.city ? `, ${event.city}` : ''}</p>
        <p className="m-0 text-muted tabular-nums">{day}, {time}</p>
        <p className="m-0 pt-1 font-semibold text-ink tabular-nums">{statusOrPrice}</p>
      </div>
    </Link>
  );
}
