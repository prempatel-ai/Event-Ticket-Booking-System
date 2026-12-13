import { useState } from 'react';
import { cx } from '../../../lib/cx.js';
import { formatPrice } from '../../../lib/format.js';
import { Button, Card, Stepper } from '../../../ui/index.js';

const STANDS = [
  { id: 'north', name: 'North stand', desc: 'Open gallery behind the goal', soldOut: false },
  { id: 'west', name: 'West stand', desc: 'Covered seating. Seats are assigned together.', soldOut: false },
  { id: 'east', name: 'East stand', desc: 'Lower bowl sidelines', soldOut: false },
  { id: 'south', name: 'South stand', desc: 'Upper tier', soldOut: true },
];

function StandButton({ stand, active, priceLabel, onSelect }) {
  return (
    <Button
      variant="plain"
      disabled={stand.soldOut}
      onClick={() => onSelect(stand)}
      className={cx(
        'w-full min-h-16 flex-col rounded-12 border-2 border-solid text-14 font-bold',
        stand.soldOut ? 'border-line bg-chip text-muted' : active ? 'border-brand bg-brand text-surface hover:text-surface' : 'border-brand bg-surface text-ink hover:bg-brand-soft'
      )}
    >
      <span>{stand.name}</span>
      <span className="text-12 font-medium">{stand.soldOut ? 'Sold out' : priceLabel}</span>
    </Button>
  );
}

function StadiumGrid({ standId, priceLabel, onSelect }) {
  return (
    <Card className="p-6 rounded-12 space-y-4">
      <h2 className="m-0 text-20 font-semibold text-ink">Pick a stand</h2>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
        <div className="sm:col-start-2"><StandButton stand={STANDS[0]} active={standId === 'north'} priceLabel={priceLabel} onSelect={onSelect} /></div>
        <div className="sm:col-start-1 sm:row-start-2"><StandButton stand={STANDS[1]} active={standId === 'west'} priceLabel={priceLabel} onSelect={onSelect} /></div>
        <div className="sm:col-start-2 sm:row-start-2 flex h-44 items-center justify-center rounded-16 bg-success-ink text-16 font-bold text-surface">Pitch</div>
        <div className="sm:col-start-3 sm:row-start-2"><StandButton stand={STANDS[2]} active={standId === 'east'} priceLabel={priceLabel} onSelect={onSelect} /></div>
        <div className="sm:col-start-2 sm:row-start-3"><StandButton stand={STANDS[3]} active={standId === 'south'} priceLabel={priceLabel} onSelect={onSelect} /></div>
      </div>
    </Card>
  );
}

/** AirSports stadium stand selector around central pitch. */
export function SportsSelector({ event, tickets, onTicketsChange, onSummaryChange }) {
  const [standId, setStandId] = useState('west');
  const selected = STANDS.find((s) => s.id === standId) || STANDS[1];
  const priceLabel = event.price === 0 ? 'Free' : formatPrice(event.price);
  const onSelect = (stand) => { if (!stand.soldOut) { setStandId(stand.id); onSummaryChange?.(`${tickets} × ${stand.name}`); } };

  return (
    <div className="space-y-4">
      <StadiumGrid standId={standId} priceLabel={priceLabel} onSelect={onSelect} />
      <Card className="p-6 rounded-12 flex flex-wrap items-center justify-between gap-4 border-2 border-brand">
        <div className="min-w-0 flex-1">
          <div className="text-17 font-semibold text-ink">{selected.name}</div>
          <div className="text-13 text-muted">{selected.desc}</div>
        </div>
        <div className="text-18 font-bold text-ink tabular-nums">{priceLabel}</div>
        <Stepper value={tickets} onChange={(next) => { onTicketsChange(next); onSummaryChange?.(`${next} × ${selected.name}`); }} min={1} max={Math.max(1, event.seatsAvailable)} label="Tickets" />
      </Card>
    </div>
  );
}
