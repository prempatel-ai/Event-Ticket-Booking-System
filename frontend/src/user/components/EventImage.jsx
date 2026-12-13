import { apiUrl } from '../../api/http.js';
import { cx, layoutClass } from '../../lib/cx.js';
import { initials } from '../../lib/format.js';
import { CATEGORY_LABELS } from '../model/eventModel.js';

const CATEGORY_TONES = {
  concert: 'bg-brand-soft text-brand-ink',
  conference: 'bg-canvas-alt text-ink',
  sports: 'bg-success-soft text-success-ink',
  theatre: 'bg-warning-soft text-warning-ink',
  comedy: 'bg-chip text-ink-2',
  movie: 'bg-brand-soft text-ink',
};

const GALLERY_TONES = [
  'bg-warning-soft text-ink',
  'bg-brand-soft text-ink-2',
  'bg-canvas-alt text-ink-2',
  'bg-success-soft text-ink-2',
  'bg-chip text-ink-2',
];

const PILL_MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

function formatDatePill(startsAt) {
  if (!startsAt) return null;
  const d = new Date(startsAt);
  if (Number.isNaN(d.getTime())) return null;
  return {
    month: PILL_MONTHS[d.getUTCMonth()],
    day: String(d.getUTCDate()),
  };
}

function DateBadge({ startsAt }) {
  const pill = formatDatePill(startsAt);
  if (!pill) return null;
  return (
    <div className="inline-flex flex-col items-center justify-center rounded-10 sm:rounded-12 bg-surface px-2 py-1 sm:px-2.5 sm:py-1.5 shadow-hairline border border-solid border-line-soft leading-none min-w-[38px] sm:min-w-[44px]">
      <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-brand">{pill.month}</span>
      <span className="text-14 sm:text-16 font-extrabold text-ink tabular-nums mt-0.5">{pill.day}</span>
    </div>
  );
}

/** Clean borderless pastel poster tile matching AirHome square cards with top-left date badge. */
export function EventImage({ event, compact = false, square = false, className }) {
  const unavailable = event.hasStarted || event.isSoldOut || event.seatsAvailable === 0;
  const tone = unavailable ? 'bg-chip text-muted' : (CATEGORY_TONES[event.category] || 'bg-chip text-ink');
  const sizeCls = square ? 'w-full aspect-square' : compact ? 'h-36' : 'h-56';
  const coverUrl = event.coverImageUrl || event.images?.[0]?.url || '';

  return (
    <div
      className={cx(
        'relative overflow-hidden box-border flex flex-col justify-between rounded-12 sm:rounded-16 p-2.5 sm:p-4',
        sizeCls,
        !coverUrl && tone,
        layoutClass(className)
      )}
    >
      {coverUrl && (
        <img
          src={apiUrl(coverUrl)}
          alt={event.name}
          className="absolute inset-0 w-full h-full object-cover"
        />
      )}
      <div className="relative z-10 flex items-start justify-between gap-1.5">
        <DateBadge startsAt={event.startsAt} />
        {event.category && (
          <span className="rounded-8 bg-surface/90 px-2 py-0.5 sm:px-2.5 sm:py-1 text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-ink whitespace-nowrap">
            {CATEGORY_LABELS[event.category] || event.category}
          </span>
        )}
      </div>
      {!coverUrl && (
        <div className="relative z-10 flex items-end justify-between">
          <div className="text-24 font-extrabold tracking-tight">{initials(event.name)}</div>
        </div>
      )}
    </div>
  );
}

function GalleryImg({ image, alt, className }) {
  return (
    <img
      src={apiUrl(image.url)}
      alt={alt}
      className={cx('w-full h-full object-cover block', className)}
    />
  );
}

/** Adaptive AirEvent photo gallery showing only uploaded images without empty placeholder boxes. */
export function EventGallery({ event }) {
  const raw = Array.isArray(event.images) ? event.images.filter((im) => im?.url) : [];
  const images = [...raw].sort((a, b) => Number(Boolean(b.is_cover)) - Number(Boolean(a.is_cover))).slice(0, 5);

  if (images.length === 0) {
    return (
      <div className="rounded-16 overflow-hidden">
        <EventImage event={event} className="h-64 md:h-80" />
      </div>
    );
  }
  if (images.length === 1) {
    return (
      <div className="rounded-16 overflow-hidden h-64 md:h-96">
        <GalleryImg image={images[0]} alt={event.name} />
      </div>
    );
  }
  if (images.length === 2) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2 rounded-16 overflow-hidden h-64 md:h-96">
        {images.map((im, i) => (
          <GalleryImg key={im.id ?? i} image={im} alt={`${event.name} photo ${i + 1}`} />
        ))}
      </div>
    );
  }
  if (images.length === 3) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-3 gap-2 rounded-16 overflow-hidden h-64 md:h-96">
        <div className="col-span-2 md:row-span-2 min-h-0">
          <GalleryImg image={images[0]} alt={event.name} />
        </div>
        {images.slice(1).map((im, i) => (
          <div key={im.id ?? i} className="min-h-0">
            <GalleryImg image={im} alt={`${event.name} photo ${i + 2}`} />
          </div>
        ))}
      </div>
    );
  }
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-2 rounded-16 overflow-hidden h-64 md:h-96">
      <div className="col-span-2 md:row-span-2 min-h-0">
        <GalleryImg image={images[0]} alt={event.name} />
      </div>
      {images.slice(1).map((im, i) => (
        <div
          key={im.id ?? i}
          className={images.length === 4 && i === 0 ? 'col-span-2 min-h-0' : 'min-h-0'}
        >
          <GalleryImg image={im} alt={`${event.name} photo ${i + 2}`} />
        </div>
      ))}
    </div>
  );
}
