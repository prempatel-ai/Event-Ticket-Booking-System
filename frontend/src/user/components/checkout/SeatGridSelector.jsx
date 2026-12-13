import { useMemo, useState } from 'react';
import { cx } from '../../../lib/cx.js';
import { formatPrice } from '../../../lib/format.js';
import { Button, Card } from '../../../ui/index.js';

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
  const start = isMovie ? 5 : 4;
  return Array.from({ length: Math.min(6, Math.max(1, targetCount)) }, (_, i) => `${row}${start + i}`);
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
  const maxSelectable = Math.min(6, Math.max(1, event.seatsAvailable));
  const [selected, setSelected] = useState(() => buildInitialSeats(isMovie, tickets));
  const priceLabel = event.price === 0 ? 'Free' : formatPrice(event.price);
  const countOptions = useMemo(() => [1, 2, 3, 4, 5, 6].filter((n) => n <= maxSelectable), [maxSelectable]);

  const applySeats = (next) => { setSelected(next); onTicketsChange(next.length); onSummaryChange?.(`Seats ${next.join(', ')}`); };
  const toggleSeat = (code) => {
    const exists = selected.includes(code);
    let next = exists ? selected.filter((s) => s !== code) : [...selected, code];
    if (!exists && next.length > maxSelectable) next = next.slice(next.length - maxSelectable);
    if (next.length > 0) applySeats(next);
  };

  return (
    <Card className="p-6 rounded-12 space-y-5 overflow-x-auto">
      {!isMovie ? (
        <div className="mx-auto w-3/4 rounded-8 bg-ink py-2.5 text-center text-14 font-semibold text-surface">Stage</div>
      ) : (
        <div className="flex flex-wrap items-center gap-2.5">
          <h2 className="m-0 mr-2 text-18 font-semibold text-ink">How many seats?</h2>
          {countOptions.map((n) => (
            <Button key={n} variant={tickets === n ? 'primary' : 'ghost'} size="sm" onClick={() => applySeats(buildInitialSeats(isMovie, Math.min(n, maxSelectable)))} className="min-w-10">{n}</Button>
          ))}
        </div>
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
