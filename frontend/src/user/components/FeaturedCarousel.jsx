import { useState } from 'react';
import { Link } from 'react-router-dom';
import { apiUrl } from '../../api/http.js';
import { useNow } from '../../lib/clock.js';
import { cx } from '../../lib/cx.js';
import { formatEventDate, formatPrice } from '../../lib/format.js';
import { Badge, Button } from '../../ui/index.js';

const BANNER_TONES = {
  concert: 'bg-brand-soft',
  conference: 'bg-canvas-alt',
  sports: 'bg-success-soft',
  theatre: 'bg-warning-soft',
  comedy: 'bg-chip',
  movie: 'bg-brand-tint',
};

function CarouselDots({ count, index, onSelect }) {
  if (count <= 1) return null;
  return (
    <div className="flex items-center justify-center gap-1.5 pt-3">
      {Array.from({ length: count }, (_, idx) => (
        <Button
          key={idx}
          variant="plain"
          size="sm"
          aria-label={`Show featured slide ${idx + 1}`}
          onClick={() => onSelect(idx)}
          className={cx(
            'min-h-0 h-2 p-0 rounded-full transition-all',
            idx === index ? 'w-5 bg-brand' : 'w-2 bg-field hover:bg-muted'
          )}
        />
      ))}
    </div>
  );
}

function FeaturedSlide({ ev, day, time, price, coverUrl, multiple, onStep }) {
  return (
    <div className={cx('relative rounded-16 border border-solid border-line overflow-hidden', BANNER_TONES[ev.category] || 'bg-canvas-alt')}>
      <div className="grid grid-cols-1 md:grid-cols-5 items-center">
        <div className="p-5 sm:p-8 md:col-span-3 space-y-3">
          <div className="flex items-center gap-2">
            <Badge tone="ok">Featured</Badge>
            <span className="text-12 font-semibold uppercase tracking-wider text-ink-2">{ev.categoryLabel}</span>
          </div>
          <h2 className="m-0 text-22 sm:text-30 font-extrabold text-ink tracking-tight">{ev.name}</h2>
          <p className="m-0 text-13 sm:text-14 text-ink-2 tabular-nums">
            {day}, {time} · {ev.venue}{ev.city ? `, ${ev.city}` : ''}
          </p>
          <div className="pt-1 flex flex-wrap items-center gap-3">
            <Link to={`/events/${ev.id}`} className="inline-flex items-center justify-center rounded-10 bg-brand px-5 min-h-10 text-14 font-semibold text-surface no-underline hover:bg-brand-ink">
              Book now · {price}
            </Link>
            {multiple && (
              <div className="flex items-center gap-1.5">
                <Button variant="ghost" size="sm" iconOnly icon="chevronLeft" aria-label="Previous featured show" onClick={() => onStep(-1)} />
                <Button variant="ghost" size="sm" iconOnly icon="chevronRight" aria-label="Next featured show" onClick={() => onStep(1)} />
              </div>
            )}
          </div>
        </div>
        <div className="hidden md:block md:col-span-2 h-60 bg-surface">
          {coverUrl ? (
            <img src={apiUrl(coverUrl)} alt={ev.name} className="w-full h-full object-cover block" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-16 font-bold text-muted">{ev.venue}</div>
          )}
        </div>
      </div>
    </div>
  );
}

/** BookMyShow-inspired horizontal featured shows banner with prev/next controls and dots. */
export function FeaturedCarousel({ events }) {
  const [index, setIndex] = useState(0);
  const now = useNow();
  if (!events || events.length === 0) return null;

  const safeIndex = index % events.length;
  const ev = events[safeIndex];
  const { day, time } = formatEventDate(ev.startsAt, now);
  const price = ev.price === 0 ? 'Free' : formatPrice(ev.price);
  const coverUrl = ev.coverImageUrl || ev.images?.[0]?.url || '';
  const step = (delta) => setIndex((prev) => (prev + delta + events.length) % events.length);

  return (
    <div>
      <FeaturedSlide ev={ev} day={day} time={time} price={price} coverUrl={coverUrl} multiple={events.length > 1} onStep={step} />
      <CarouselDots count={events.length} index={safeIndex} onSelect={setIndex} />
    </div>
  );
}
