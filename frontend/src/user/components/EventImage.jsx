import { cx, layoutClass } from '../../lib/cx.js';
import { initials } from '../../lib/format.js';
import { CATEGORY_LABELS } from '../model/eventModel.js';

const CATEGORY_TONES = {
  concert: 'bg-brand-soft text-brand-ink',
  conference: 'bg-chip text-ink',
  sports: 'bg-success-soft text-success-ink',
  theatre: 'bg-warning-soft text-warning-ink',
  comedy: 'bg-chip text-ink-2',
  movie: 'bg-brand-soft text-ink',
};

/** Typographic poster tile for an event (no stock photos, raw codes, or gradients). */
export function EventImage({ event, compact = false, className }) {
  const unavailable = event.hasStarted || event.isSoldOut || event.seatsAvailable === 0;
  const tone = unavailable ? 'bg-chip text-muted' : (CATEGORY_TONES[event.category] || 'bg-chip text-ink');
  return (
    <div
      className={cx(
        'flex flex-col justify-between rounded-8 border border-line p-4',
        compact ? 'h-36' : 'h-48',
        tone,
        layoutClass(className)
      )}
    >
      <div className="text-11 font-semibold uppercase tracking-wider opacity-80">
        {CATEGORY_LABELS[event.category] || event.category}
      </div>
      <div className="text-22 font-bold tracking-tight">{initials(event.name)}</div>
    </div>
  );
}
