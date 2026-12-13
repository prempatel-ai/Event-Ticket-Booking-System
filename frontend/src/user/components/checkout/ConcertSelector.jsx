import { useState } from 'react';
import { cx } from '../../../lib/cx.js';
import { formatPrice } from '../../../lib/format.js';
import { Button, Card, Stepper } from '../../../ui/index.js';

const ZONES = [
  { id: 'fan_pit', name: 'Fan pit', desc: 'Standing, closest to the stage', widthCls: 'w-1/2', padCls: 'py-6' },
  { id: 'general', name: 'General standing', desc: 'Open floor behind the fan pit', widthCls: 'w-4/5', padCls: 'py-10' },
  { id: 'balcony', name: 'Balcony seating', desc: 'Numbered elevated seating', widthCls: 'w-full', padCls: 'py-5' },
];

function ZoneMap({ zoneId, onPick }) {
  return (
    <Card className="p-6 rounded-12 space-y-4">
      <h2 className="m-0 text-20 font-semibold text-ink">Choose your zone</h2>
      <div className="space-y-2.5 flex flex-col items-center">
        <div className="w-3/4 rounded-8 bg-ink py-2.5 text-center text-14 font-semibold text-surface">Stage</div>
        {ZONES.map((z) => (
          <Button
            key={z.id}
            variant="plain"
            onClick={() => onPick(z)}
            className={cx(
              z.widthCls,
              z.padCls,
              'rounded-10 border-2 border-solid text-14 font-bold',
              z.id === zoneId ? 'bg-brand-soft border-brand text-brand' : 'bg-canvas border-line text-ink hover:border-brand-line'
            )}
          >
            {z.name}
          </Button>
        ))}
      </div>
    </Card>
  );
}

function ZoneRow({ zone, active, priceLabel, tickets, maxSeats, onPick, onTicketsChange }) {
  return (
    <div className={cx('flex flex-wrap items-center justify-between gap-4 rounded-12 border-2 border-solid p-4', active ? 'border-brand bg-brand-row' : 'border-line bg-surface')}>
      <Button variant="plain" onClick={() => onPick(zone)} className="min-w-0 flex-1 flex-col items-start text-left px-0">
        <span className="text-17 font-semibold text-ink">{zone.name}</span>
        <span className="text-13 font-normal text-muted">{zone.desc}</span>
      </Button>
      <div className="text-18 font-bold text-ink tabular-nums">{priceLabel}</div>
      {active && <Stepper value={tickets} onChange={onTicketsChange} min={1} max={maxSeats} label={zone.name} />}
    </div>
  );
}

/** AirConcert visual zone map + zone quantity selector. */
export function ConcertSelector({ event, tickets, onTicketsChange, onSummaryChange }) {
  const [zoneId, setZoneId] = useState('fan_pit');
  const priceLabel = event.price === 0 ? 'Free' : formatPrice(event.price);
  const pickZone = (z) => { setZoneId(z.id); onSummaryChange?.(`${tickets} × ${z.name}`); };

  return (
    <div className="space-y-4">
      <ZoneMap zoneId={zoneId} onPick={pickZone} />
      <Card className="p-6 rounded-12 space-y-3">
        {ZONES.map((z) => (
          <ZoneRow
            key={z.id}
            zone={z}
            active={z.id === zoneId}
            priceLabel={priceLabel}
            tickets={tickets}
            maxSeats={Math.max(1, event.seatsAvailable)}
            onPick={pickZone}
            onTicketsChange={(next) => { onTicketsChange(next); onSummaryChange?.(`${next} × ${z.name}`); }}
          />
        ))}
      </Card>
    </div>
  );
}
