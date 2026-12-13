import { useMemo, useState } from 'react';
import { cx } from '../../../lib/cx.js';
import { formatPrice } from '../../../lib/format.js';
import { Card } from '../../../ui/index.js';
import { SeatCountVehicle } from './SeatCountVehicle.jsx';

const MOVIE_ROWS = [
  { tier: 'Recliner', rows: [{ label: 'E', count: 10, sold: [1, 2] }] },
  { tier: 'Executive', rows: [{ label: 'C', count: 10, sold: [4, 7] }, { label: 'B', count: 10, sold: [8, 9] }, { label: 'A', count: 10, sold: [1] }] },
];

const THEATRE_ROWS = [
  { tier: 'Front stalls', rows: [{ label: 'A', count: 10, sold: [3, 4] }, { label: 'B', count: 10, sold: [9] }] },
  { tier: 'Rear stalls', rows: [{ label: 'C', count: 10, sold: [1, 2] }, { label: 'D', count: 10, sold: [9, 10] }] },
];

function buildInitialSeats(isMovie, targetCount) {
  const row = isMovie ? 'E' : 'B';
  const sold = isMovie ? [1, 2] : [9];
  const available = Array.from({ length: 10 }, (_, i) => i + 1).filter((n) => !sold.includes(n));
  return available.slice(0, Math.min(10, Math.max(1, targetCount))).map((n) => `${row}${n}`);
}

function SeatRow({ row, selected, onToggle }) {
  return (
    <div className="flex items-center justify-center gap-1.5">
      <span className="w-6 text-13 font-bold text-ink">{row.label}</span>
      {Array.from({ length: row.count }, (_, idx) => {
        const num = idx + 1;
        const code = `${row.label}${num}`;
        const isSold = row.sold.includes(num);
        const isSel = selected.includes(code);
        return (
          <button
            key={code}
            type="button"
            disabled={isSold}
            aria-label={`Seat ${code} ${isSold ? 'sold' : isSel ? 'selected' : 'available'}`}
            onClick={() => onToggle(code)}
            className={cx(
              'inline-flex items-center justify-center h-8 w-8 text-12 font-semibold rounded-6 border border-solid transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand focus-visible:outline-offset-2',
              isSold
                ? 'border-line bg-chip text-muted cursor-not-allowed opacity-70'
                : isSel
                  ? 'border-brand bg-brand text-surface cursor-pointer'
                  : 'border-brand bg-surface text-brand hover:bg-brand-soft cursor-pointer'
            )}
          >
            {num}
          </button>
        );
      })}
    </div>
  );
}

function SeatLegend() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-6 pt-2 text-13 text-ink-2">
      <div className="flex items-center gap-2"><span className="h-4 w-4 rounded-4 border border-solid border-brand bg-surface" />Available</div>
      <div className="flex items-center gap-2"><span className="h-4 w-4 rounded-4 border border-solid border-brand bg-brand" />Selected</div>
      <div className="flex items-center gap-2"><span className="h-4 w-4 rounded-4 border border-solid border-line bg-chip" />Sold</div>
    </div>
  );
}

/** AirTheatre & AirMovie interactive seat grid selector. */
export function SeatGridSelector({ event, tickets, onTicketsChange, onSummaryChange }) {
  const isMovie = event.category === 'movie';
  const sections = isMovie ? MOVIE_ROWS : THEATRE_ROWS;
  const maxSelectable = Math.min(10, Math.max(1, event.seatsAvailable));
  const [selected, setSelected] = useState(() => buildInitialSeats(isMovie, tickets));
  const priceLabel = event.price === 0 ? 'Free' : formatPrice(event.price);
  const countOptions = useMemo(() => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].filter((n) => n <= maxSelectable), [maxSelectable]);

  const applySeats = (next) => { setSelected(next); onTicketsChange(next.length); onSummaryChange?.(`Seats ${next.join(', ')}`); };
  const toggleSeat = (code) => {
    const exists = selected.includes(code);
    let next = exists ? selected.filter((s) => s !== code) : [...selected, code];
    if (!exists && next.length > maxSelectable) next = next.slice(next.length - maxSelectable);
    if (next.length > 0) applySeats(next);
  };

  return (
    <Card className="p-6 rounded-12 space-y-5 overflow-x-auto">
      <div className="flex flex-col items-center gap-3 pb-4 border-0 border-b border-solid border-line-soft">
        <h2 className="m-0 text-18 font-semibold text-ink">How many seats?</h2>
        <SeatCountVehicle count={selected.length} />
        <div className="flex flex-wrap items-center justify-center gap-2">
          {countOptions.map((n) => {
            const active = selected.length === n;
            return (
              <button
                key={n}
                type="button"
                aria-label={`${n} ${n === 1 ? 'seat' : 'seats'}`}
                onClick={() => applySeats(buildInitialSeats(isMovie, Math.min(n, maxSelectable)))}
                className={cx(
                  'w-9 h-9 rounded-full text-14 font-semibold border-0 cursor-pointer transition-colors',
                  active ? 'bg-brand text-surface' : 'bg-transparent text-ink hover:bg-chip'
                )}
              >
                {n}
              </button>
            );
          })}
        </div>
      </div>
      {!isMovie && (
        <div className="mx-auto w-3/4 rounded-8 bg-ink py-2.5 text-center text-14 font-semibold text-surface">Stage</div>
      )}
      {sections.map((sec) => (
        <div key={sec.tier} className="space-y-2.5">
          <div className="text-14 font-bold text-ink">{sec.tier}, {priceLabel}</div>
          {sec.rows.map((row) => <SeatRow key={row.label} row={row} selected={selected} onToggle={toggleSeat} />)}
        </div>
      ))}
      {isMovie && <div className="mx-auto w-3/5 border-0 border-t-4 border-solid border-brand-light pt-3 text-center text-13 text-muted">All eyes this way</div>}
      <SeatLegend />
    </Card>
  );
}
