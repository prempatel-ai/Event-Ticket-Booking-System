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

/** Square or banner typographic poster tile matching AirHome / AirBookings aspect ratios. */
export function EventImage({ event, compact = false, square = false, className }) {
  const unavailable = event.hasStarted || event.isSoldOut || event.seatsAvailable === 0;
  const tone = unavailable ? 'bg-chip text-muted' : (CATEGORY_TONES[event.category] || 'bg-chip text-ink');
  const sizeCls = square ? 'w-full aspect-square' : compact ? 'h-36' : 'h-56';

  return (
    <div
      className={cx(
        'flex flex-col justify-between rounded-16 border border-line p-5',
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
