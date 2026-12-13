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

/** Typographic poster tile for an event (no stock photos or gradients). */
export function EventImage({ event, compact = false, className }) {
  const tone = CATEGORY_TONES[event.category] || 'bg-chip text-ink';
  return (
    <div
      className={cx(
        'flex flex-col justify-between rounded-8 border border-line p-4',
        compact ? 'h-36' : 'h-48',
        tone,
        layoutClass(className)
      )}
    >
      <div className="flex items-center justify-between gap-2 text-11 font-semibold uppercase tracking-wider opacity-80">
        <span>{CATEGORY_LABELS[event.category] || event.category}</span>
        <span className="tabular-nums">{event.code}</span>
      </div>
      <div className="text-22 font-bold tracking-tight">{initials(event.name)}</div>
    </div>
  );
}
