import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../auth/useAuth.js';
import { formatPrice } from '../../lib/format.js';
import { Badge, Button, Card, Stepper } from '../../ui/index.js';

/** Elevated AirEvent ticket selection card navigating to /checkout/:id or /login?next=... */
export function TicketBox({ event }) {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [tickets, setTickets] = useState(1);
  const unavailable = event.hasStarted || event.isSoldOut || event.seatsAvailable === 0;
  const priceLabel = event.price === 0 ? 'Free' : `${formatPrice(event.price)} onwards`;
  const totalLabel = event.price === 0 ? 'Free' : formatPrice(event.price * tickets);

  const onContinue = () => {
    const dest = `/checkout/${event.id}?tickets=${tickets}`;
    navigate(isAuthenticated ? dest : `/login?next=${encodeURIComponent(dest)}`);
  };

  return (
    <Card className="p-6 rounded-16 shadow-seg space-y-4">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-22 font-bold text-ink tabular-nums">{priceLabel}</span>
        {unavailable ? (
          <Badge tone={event.isSoldOut ? 'no' : 'ps'}>{event.isSoldOut ? 'Sold out' : 'Started'}</Badge>
        ) : (
          <span className="text-14 text-muted tabular-nums">{event.seatsAvailable} seats left</span>
        )}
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
        {unavailable ? 'Unavailable' : 'Book tickets'}
      </Button>
      {!unavailable && <p className="m-0 text-center text-13 text-muted">You won’t be charged yet.</p>}
    </Card>
  );
}
