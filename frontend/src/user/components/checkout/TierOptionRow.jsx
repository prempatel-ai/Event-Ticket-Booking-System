import { cx } from '../../../lib/cx.js';
import { Button, Stepper } from '../../../ui/index.js';

/** Shared selectable tier row (concert zone or conference pass) with quantity stepper. */
export function TierOptionRow({ option, active, priceLabel, tickets, maxSeats, onPick, onTicketsChange }) {
  return (
    <div
      className={cx(
        'flex flex-wrap items-center justify-between gap-4 rounded-12 border-2 border-solid p-4',
        active ? 'border-brand bg-brand-row' : 'border-line bg-surface'
      )}
    >
      <Button variant="plain" onClick={() => onPick(option)} className="min-w-0 flex-1 flex-col items-start text-left px-0">
        <span className="text-17 font-semibold text-ink">{option.name}</span>
        <span className="text-13 font-normal text-muted">{option.desc}</span>
      </Button>
      <div className="text-18 font-bold text-ink tabular-nums">{priceLabel}</div>
      {active && <Stepper value={tickets} onChange={onTicketsChange} min={1} max={maxSeats} label={option.name} />}
    </div>
  );
}
