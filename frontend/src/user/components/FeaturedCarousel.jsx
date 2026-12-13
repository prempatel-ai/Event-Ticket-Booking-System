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
        'snap-start shrink-0 w-full md:w-[82%] lg:w-[76%] rounded-16 border border-solid border-line overflow-hidden no-underline text-ink block hover:border-brand-line transition-colors',
        BANNER_TONES[ev.category] || 'bg-canvas-alt'
      )}
    >
      <div className="grid grid-cols-1 sm:grid-cols-5 items-center">
        <div className="p-5 sm:p-7 sm:col-span-3 space-y-1.5">
          <div className="text-11 font-bold uppercase tracking-wider text-ink-2">{ev.categoryLabel}</div>
          <h2 className="m-0 text-20 sm:text-28 font-extrabold text-ink tracking-tight leading-tight">{ev.name}</h2>
          <p className="m-0 text-13 sm:text-14 text-ink-2 tabular-nums">
            {day}, {time} · {ev.venue}{ev.city ? `, ${ev.city}` : ''}
          </p>
        </div>
        <div className="h-40 sm:h-52 sm:col-span-2 bg-surface">
          {coverUrl ? (
            <img src={apiUrl(coverUrl)} alt={ev.name} className="w-full h-full object-cover block" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-15 font-bold text-muted">{ev.venue}</div>
          )}
        </div>
      </div>
    </Link>
  );
}

/** Horizontal strip of clickable featured event banners (no buttons, badges, or slider arrows). */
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
