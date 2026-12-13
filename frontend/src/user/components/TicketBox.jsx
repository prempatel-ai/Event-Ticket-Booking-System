import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../auth/useAuth.js';
import { useNow } from '../../lib/clock.js';
import { formatEventDate, formatPrice } from '../../lib/format.js';
import { Badge, Button, Card, Stepper } from '../../ui/index.js';
import { getAvailabilityStatus } from '../model/categoryBlueprints.js';

/** Elevated AirEvent ticket selection card without exposing exact seat counts. */
export function TicketBox({ event }) {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const now = useNow();
  const [tickets, setTickets] = useState(1);
  const { label: statusLabel, tone: statusTone, unavailable } = getAvailabilityStatus(event);
  const { day, time } = formatEventDate(event.startsAt, now);
  const priceLabel = event.price === 0 ? 'Free' : `${formatPrice(event.price)} onwards`;
  const totalLabel = event.price === 0 ? 'Free' : formatPrice(event.price * tickets);

  const onContinue = () => {
    const dest = `/checkout/${event.id}?tickets=${tickets}`;
    navigate(isAuthenticated ? dest : `/login?next=${encodeURIComponent(dest)}`);
  };

  return (
    <Card className="p-6 rounded-16 shadow-seg space-y-4">
      <div className="space-y-1 text-13 text-muted pb-3 border-b border-line">
        <div className="font-semibold text-ink tabular-nums">{day} · {time}</div>
        <div className="truncate">{event.venue}{event.city ? `, ${event.city}` : ''}</div>
      </div>
      <div className="flex items-center justify-between gap-2">
        <span className="text-22 font-bold text-ink tabular-nums">{priceLabel}</span>
        <Badge tone={statusTone}>{statusLabel}</Badge>
      </div>
      {!unavailable && (
        <div className="flex items-center justify-between gap-3 border-t border-line pt-4">
          <span className="text-14 font-medium text-ink">Tickets</span>
          <Stepper value={tickets} onChange={setTickets} min={1} max={event.seatsAvailable} label="Tickets" />
        </div>
      )}
      <div className="flex items-center justify-between border-t border-line pt-4 text-14 font-semibold">
        <span>Total</span>
        <span className="tabular-nums">{totalLabel}</span>
      </div>
      <Button variant="primary" className="w-full min-h-12" disabled={unavailable} onClick={onContinue}>
        {unavailable ? statusLabel : 'Book tickets'}
      </Button>
      {!unavailable && <p className="m-0 text-center text-13 text-muted">You won’t be charged yet.</p>}
    </Card>
  );
}
