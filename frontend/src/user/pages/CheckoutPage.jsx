import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../auth/useAuth.js';
import { useNow } from '../../lib/clock.js';
import { formatEventDate, formatPrice } from '../../lib/format.js';
import { useAsync } from '../../lib/useAsync.js';
import { Button, Card, ErrorBanner, PageTitle, Stepper } from '../../ui/index.js';
import { bookEvent, getEventDetail } from '../api/userApi.js';
import { CheckoutSkeleton } from '../components/skeletons/CheckoutSkeleton.jsx';
import { UserLayout } from '../layout/UserLayout.jsx';

function parseTickets(raw) {
  const n = Number(raw);
  return Number.isInteger(n) && n >= 1 ? n : 1;
}

function CheckoutSummary({ event, tickets, onTicketsChange, submitting, submitError, onConfirm }) {
  const { user } = useAuth();
  const now = useNow();
  const { day, time } = formatEventDate(event.startsAt, now);
  const total = event.price === 0 ? 'Free' : formatPrice(event.price * tickets);

  return (
    <Card className="p-6 space-y-5 max-w-xl">
      <div>
        <h2 className="text-18 font-semibold text-ink">{event.name}</h2>
        <p className="mt-1 text-13 text-muted tabular-nums">
          {day} · {time} · {event.venue}
        </p>
      </div>
      <div className="border-t border-line pt-4 text-13 space-y-1">
        <div className="font-medium text-ink">Attendee</div>
        <div className="text-muted">
          {user?.name} ({user?.email})
        </div>
      </div>
      <div className="flex items-center justify-between border-t border-line pt-4">
        <span className="text-14 font-medium text-ink">Tickets</span>
        <Stepper value={tickets} onChange={onTicketsChange} min={1} max={Math.max(1, event.seatsAvailable)} label="Tickets" />
      </div>
      <div className="flex items-center justify-between border-t border-line pt-4 text-16 font-semibold">
        <span>Total</span>
        <span className="tabular-nums">{total}</span>
      </div>
      {submitError && <ErrorBanner message={submitError} />}
      <Button variant="primary" className="w-full" disabled={submitting} onClick={onConfirm}>
        {submitting ? 'Confirming…' : 'Confirm booking'}
      </Button>
    </Card>
  );
}

/** Review-and-confirm booking page calling POST /api/events/:id/book. */
export function CheckoutPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [tickets, setTickets] = useState(() => parseTickets(searchParams.get('tickets')));
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const { data: event, loading, error, reload } = useAsync(() => getEventDetail(id), [id]);

  const onConfirm = async () => {
    setSubmitting(true);
    setSubmitError('');
    try {
      const booking = await bookEvent(event.id, tickets);
      navigate(`/bookings/${booking.id}`, { replace: true, state: { booking } });
    } catch (err) {
      setSubmitError(err.message || 'Could not complete booking.');
      setSubmitting(false);
    }
  };

  return (
    <UserLayout>
      <div className="space-y-4">
        <Link to={`/events/${id}`} className="inline-block text-13 font-medium text-brand no-underline hover:underline">
          ← Back to event
        </Link>
        <PageTitle>Review booking</PageTitle>
        {loading && <CheckoutSkeleton />}
        {error && <ErrorBanner message={error.message || 'Could not load event.'} onRetry={reload} />}
        {!loading && !error && event && (
          <CheckoutSummary event={event} tickets={tickets} onTicketsChange={setTickets} submitting={submitting} submitError={submitError} onConfirm={onConfirm} />
        )}
      </div>
    </UserLayout>
  );
}
