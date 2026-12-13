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

function buildRingTrack(events) {
  const track = [...events];
  while (track.length < 4) track.push(...events);
  return track;
}

function BannerCard({ ev, now, single = false, duplicate = false }) {
  const { day, time } = formatEventDate(ev.startsAt, now);
  const coverUrl = ev.coverImageUrl || ev.images?.[0]?.url || '';

  return (
    <Link
      to={`/events/${ev.id}`}
      tabIndex={duplicate ? -1 : undefined}
      aria-hidden={duplicate || undefined}
      className={cx(
        'group relative shrink-0 h-44 sm:h-56 rounded-16 border border-solid border-line overflow-hidden no-underline block hover:border-brand transition-colors',
        single ? 'w-full' : 'w-[82vw] sm:w-[460px] md:w-[540px]',
        !coverUrl && (BANNER_TONES[ev.category] || 'bg-canvas-alt')
      )}
    >
      {coverUrl && (
        <img
          src={apiUrl(coverUrl)}
          alt={duplicate ? '' : ev.name}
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

/** Seamless infinite ring scroller of clickable featured event banners (never cuts off). */
export function FeaturedCarousel({ events }) {
  const now = useNow();
  if (!events || events.length === 0) return null;
  if (events.length === 1) return <BannerCard ev={events[0]} now={now} single />;

  const ring = buildRingTrack(events);

  return (
    <div className="overflow-hidden">
      <div className="animate-featured-scroll flex w-max">
        <div className="flex shrink-0 gap-4 pr-4">
          {ring.map((ev, idx) => (
            <BannerCard key={`a-${ev.id}-${idx}`} ev={ev} now={now} duplicate={idx >= events.length} />
          ))}
        </div>
        <div className="flex shrink-0 gap-4 pr-4" aria-hidden="true">
          {ring.map((ev, idx) => (
            <BannerCard key={`b-${ev.id}-${idx}`} ev={ev} now={now} duplicate />
          ))}
        </div>
      </div>
    </div>
  );
}
