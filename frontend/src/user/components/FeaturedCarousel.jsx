import { Link } from 'react-router-dom';
import { apiUrl } from '../../api/http.js';
import { useNow } from '../../lib/clock.js';
import { cx } from '../../lib/cx.js';
import { formatEventDate } from '../../lib/format.js';

const BANNER_TONES = {
  concert: 'bg-brand-soft',
  conference: 'bg-canvas-alt',
  sports: 'bg-success-soft',
  theatre: 'bg-warning-soft',
  comedy: 'bg-chip',
  movie: 'bg-brand-tint',
};

function BannerCard({ ev, now }) {
  const { day, time } = formatEventDate(ev.startsAt, now);
  const coverUrl = ev.coverImageUrl || ev.images?.[0]?.url || '';

  return (
    <Link
      to={`/events/${ev.id}`}
      className={cx(
        'group relative snap-start shrink-0 w-[88%] sm:w-[76%] md:w-[58%] h-44 sm:h-56 rounded-16 border border-solid border-line overflow-hidden no-underline block hover:border-brand transition-colors',
        !coverUrl && (BANNER_TONES[ev.category] || 'bg-canvas-alt')
      )}
    >
      {coverUrl && (
        <img
          src={apiUrl(coverUrl)}
          alt={ev.name}
          className="w-full h-full object-cover block group-hover:scale-[1.02] transition-transform duration-300"
        />
      )}
      <div
        className={cx(
          'absolute inset-x-0 bottom-0 px-4 py-3 sm:px-6 sm:py-4',
          coverUrl ? 'bg-ink/80 text-surface' : 'text-ink'
        )}
      >
        <div className="text-11 font-semibold uppercase tracking-wider opacity-80">
          {ev.categoryLabel} · {day}, {time}
        </div>
        <h2 className="m-0 mt-0.5 text-18 sm:text-22 font-bold tracking-tight truncate">{ev.name}</h2>
        <p className="m-0 text-12 sm:text-13 opacity-80 truncate">
          {ev.venue}{ev.city ? `, ${ev.city}` : ''}
        </p>
      </div>
    </Link>
  );
}

/** Horizontal strip of image-first clickable event banners (no buttons, badges, or slider arrows). */
export function FeaturedCarousel({ events }) {
  const now = useNow();
  if (!events || events.length === 0) return null;

  return (
    <div className="no-scrollbar flex gap-4 overflow-x-auto snap-x snap-mandatory">
      {events.map((ev) => (
        <BannerCard key={ev.id} ev={ev} now={now} />
      ))}
    </div>
  );
}
