import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../auth/useAuth.js';
import { useNow } from '../../lib/clock.js';
import { formatEventDate, formatPrice } from '../../lib/format.js';
import { Button } from '../../ui/index.js';
import { useWishlist } from '../model/useWishlist.js';
import { EventImage } from './EventImage.jsx';

function WishlistButton({ saved, name, onToggle }) {
  return (
    <Button
      variant="plain"
      size="sm"
      iconOnly
      icon={saved ? 'heartFilled' : 'heart'}
      aria-label={saved ? `Remove ${name} from wishlist` : `Save ${name} to wishlist`}
      aria-pressed={saved}
      onClick={onToggle}
      className={`h-8 w-8 rounded-full ${saved ? 'text-danger hover:text-danger' : 'text-muted hover:text-ink'}`}
    />
  );
}

/** Clean AirHome-style event card with square poster tile, 4 text lines, and visible wishlist button. */
export function EventCard({ event }) {
  const now = useNow();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { has, toggle } = useWishlist();
  const saved = has(event.id);
  const { day, time } = formatEventDate(event.startsAt, now);
  const priceLabel = event.price === 0 ? 'Free' : formatPrice(event.price);
  const unavailable = event.hasStarted || event.isSoldOut || event.seatsAvailable === 0;
  const statusOrPrice = unavailable ? (event.isSoldOut ? 'Sold out' : 'Started') : priceLabel;

  const onToggle = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isAuthenticated) return navigate(`/login?next=${encodeURIComponent(`${location.pathname}${location.search}`)}`);
    toggle(event.id);
  };

  return (
    <Link to={`/events/${event.id}`} className="block no-underline group min-w-0">
      <EventImage event={event} square />
      <div className="mt-2.5 sm:mt-3 space-y-0.5 text-12 sm:text-14 leading-snug">
        <h3 className="m-0 text-14 sm:text-15 font-semibold text-ink group-hover:text-brand truncate">{event.name}</h3>
        <p className="m-0 text-muted truncate">{event.venue}{event.city ? `, ${event.city}` : ''}</p>
        <p className="m-0 text-muted tabular-nums truncate">{day}, {time}</p>
        <div className="pt-1 flex items-center justify-between gap-1.5">
          <span className="text-13 sm:text-14 font-semibold text-ink tabular-nums">{statusOrPrice}</span>
          <WishlistButton saved={saved} name={event.name} onToggle={onToggle} />
        </div>
      </div>
    </Link>
  );
}
