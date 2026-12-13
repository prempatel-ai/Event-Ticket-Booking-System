import { useState } from 'react';
import { cx } from '../../../lib/cx.js';
import { Button, Card, Stepper } from '../../../ui/index.js';

const TABLES = [
  { id: 1, label: 'Table 1', cap: 4, booked: false },
  { id: 2, label: 'Table 2', cap: 4, booked: true },
  { id: 3, label: 'Table 3', cap: 4, booked: false },
  { id: 4, label: 'Table 4', cap: 4, booked: false },
  { id: 5, label: 'Table 5', cap: 4, booked: true },
  { id: 6, label: 'Table 6', cap: 2, booked: false },
  { id: 7, label: 'Table 7', cap: 2, booked: false },
  { id: 8, label: 'Table 8', cap: 2, booked: false },
];

function TableButton({ table, active, onSelect }) {
  return (
    <Button
      variant="plain"
      disabled={table.booked}
      aria-label={table.label}
      onClick={() => onSelect(table)}
      className={cx(
        'mx-auto h-24 w-24 flex-col rounded-full border-2 border-solid text-13 font-bold leading-tight',
        table.booked
          ? 'border-line bg-chip text-muted'
          : active
            ? 'border-brand bg-brand text-surface hover:text-surface'
            : 'border-brand bg-surface text-ink hover:bg-brand-soft'
      )}
    >
      <span>{table.label}</span>
      <span className="text-12 font-medium">{table.booked ? 'Booked' : `${table.cap} seats`}</span>
    </Button>
  );
}

/** AirComedy interactive table-seating selector + people count stepper. */
export function ComedySelector({ event, tickets, onTicketsChange, onSummaryChange }) {
  const [selectedId, setSelectedId] = useState(3);
  const selected = TABLES.find((t) => t.id === selectedId) || TABLES[2];

  const selectTable = (t) => {
    if (t.booked) return;
    setSelectedId(t.id);
    onSummaryChange?.(`${t.label} · ${tickets} ${tickets === 1 ? 'person' : 'people'}`);
  };

  return (
    <div className="space-y-4">
      <Card className="p-6 rounded-12 space-y-5 overflow-x-auto">
        <div className="mx-auto w-3/4 rounded-8 bg-ink py-2.5 text-center text-14 font-semibold text-surface">Comic</div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-5 py-3">
          {TABLES.map((t) => <TableButton key={t.id} table={t} active={t.id === selectedId} onSelect={selectTable} />)}
        </div>
        <p className="m-0 text-14 text-muted">Front tables may be part of the show.</p>
      </Card>
      <Card className="p-6 rounded-12 flex flex-wrap items-center justify-between gap-4">
        <div className="text-15 text-ink"><strong>{selected.label}</strong>, how many people?</div>
        <Stepper value={tickets} onChange={(next) => { onTicketsChange(next); onSummaryChange?.(`${selected.label} · ${next} ${next === 1 ? 'person' : 'people'}`); }} min={1} max={Math.max(1, event.seatsAvailable)} label="People" />
      </Card>
    </div>
  );
}
