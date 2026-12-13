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
    <div className="inline-flex flex-col items-center justify-center rounded-12 bg-surface px-2.5 py-1.5 shadow-hairline border border-solid border-line-soft leading-none min-w-[44px]">
      <span className="text-[10px] font-bold uppercase tracking-wider text-brand">{pill.month}</span>
      <span className="text-16 font-extrabold text-ink tabular-nums mt-0.5">{pill.day}</span>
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
        'relative overflow-hidden box-border flex flex-col justify-between rounded-16 p-4',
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
      <div className="relative z-10 flex items-start justify-between gap-2">
        <DateBadge startsAt={event.startsAt} />
        <span className="rounded-full bg-surface/85 backdrop-blur-xs px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-ink">
          {CATEGORY_LABELS[event.category] || event.category}
        </span>
      </div>
      {!coverUrl && (
        <div className="relative z-10 flex items-end justify-between">
          <div className="text-24 font-extrabold tracking-tight">{initials(event.name)}</div>
        </div>
      )}
    </div>
  );
}

function GalleryTile({ image, event, slotIndex, primary = false }) {
  if (image?.url) {
    return (
      <img
        src={apiUrl(image.url)}
        alt={primary ? event.name : `${event.name} photo ${slotIndex + 1}`}
        className="w-full h-full min-h-36 object-cover block"
      />
    );
  }
  const tone = GALLERY_TONES[slotIndex % GALLERY_TONES.length];
  return (
    <div
      className={cx(
        'w-full h-full flex flex-col p-5',
        primary ? 'min-h-64 justify-between' : 'min-h-36 items-center justify-center text-14',
        tone
      )}
    >
      {primary ? (
        <>
          <span className="text-11 font-semibold uppercase tracking-wider opacity-75">
            {CATEGORY_LABELS[event.category] || event.category}
          </span>
          <span className="text-30 font-extrabold tracking-tight">{initials(event.name)}</span>
        </>
      ) : (
        <span>{event.categoryLabel || 'Event'}</span>
      )}
    </div>
  );
}

/** AirEvent 5-tile photo collage grid (2fr 1fr 1fr) showing real event images or pastel placeholders. */
export function EventGallery({ event }) {
  const images = Array.isArray(event.images) ? event.images : [];
  const slots = [0, 1, 2, 3, 4];

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-2 rounded-16 overflow-hidden">
      {slots.map((slotIndex) => (
        <div key={slotIndex} className={slotIndex === 0 ? 'col-span-2 md:row-span-2' : ''}>
          <GalleryTile image={images[slotIndex]} event={event} slotIndex={slotIndex} primary={slotIndex === 0} />
        </div>
      ))}
    </div>
  );
}
