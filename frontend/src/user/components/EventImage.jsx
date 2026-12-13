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

/** Clean borderless pastel poster tile matching AirHome square cards. */
export function EventImage({ event, compact = false, square = false, className }) {
  const unavailable = event.hasStarted || event.isSoldOut || event.seatsAvailable === 0;
  const tone = unavailable ? 'bg-chip text-muted' : (CATEGORY_TONES[event.category] || 'bg-chip text-ink');
  const sizeCls = square ? 'w-full aspect-square' : compact ? 'h-36' : 'h-56';

  return (
    <div
      className={cx(
        'box-border flex flex-col justify-between rounded-16 p-5',
        sizeCls,
        tone,
        layoutClass(className)
      )}
    >
      <div className="text-11 font-semibold uppercase tracking-wider opacity-75">
        {CATEGORY_LABELS[event.category] || event.category}
      </div>
      <div className="text-24 font-extrabold tracking-tight">{initials(event.name)}</div>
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
