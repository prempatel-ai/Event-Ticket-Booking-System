import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../auth/useAuth.js';
import { useNow } from '../../lib/clock.js';
import { formatEventDate, formatPrice } from '../../lib/format.js';
import { useAsync } from '../../lib/useAsync.js';
import { Button, Card, ErrorBanner, PageTitle, SectionTitle, Stepper } from '../../ui/index.js';
import { bookEvent, getEventDetail } from '../api/userApi.js';
import { EventImage } from '../components/EventImage.jsx';
import { CheckoutSkeleton } from '../components/skeletons/CheckoutSkeleton.jsx';
import { UserLayout } from '../layout/UserLayout.jsx';

function parseTickets(raw) {
  const n = Number(raw);
  return Number.isInteger(n) && n >= 1 ? n : 1;
}

function CheckoutLeft({ user }) {
  return (
    <div className="space-y-6 lg:col-span-2">
      <div className="border-t border-line pt-6 space-y-3">
        <SectionTitle>Your tickets go to</SectionTitle>
        <div className="rounded-12 border border-line p-4 text-14">
          <div className="font-semibold text-ink">{user?.name}</div>
          <div className="text-muted">{user?.email}</div>
        </div>
      </div>
      <div className="border-t border-line pt-6 space-y-3">
        <SectionTitle>Common questions</SectionTitle>
        <details open className="border-b border-line pb-3 text-14">
          <summary className="cursor-pointer font-semibold text-ink py-2">Can I cancel my booking?</summary>
          <p className="m-0 text-muted">Yes. You can cancel anytime from My bookings before the event starts and seats are returned immediately.</p>
        </details>
        <details className="border-b border-line pb-3 text-14">
          <summary className="cursor-pointer font-semibold text-ink py-2">How do I get my ticket?</summary>
          <p className="m-0 text-muted">Your booking reference appears immediately after confirmation and stays in My bookings.</p>
        </details>
      </div>
    </div>
  );
}

function CheckoutSummary({ event, tickets, onTicketsChange, submitting, submitError, onConfirm }) {
  const now = useNow();
  const { day, time } = formatEventDate(event.startsAt, now);
  const total = event.price === 0 ? 'Free' : formatPrice(event.price * tickets);
  return (
    <Card className="p-6 rounded-16 shadow-seg space-y-4">
      <EventImage event={event} compact />
      <div>
        <h2 className="m-0 text-18 font-semibold text-ink">{event.name}</h2>
        <p className="mt-1 text-13 text-muted tabular-nums">{day}, {time} · {event.venue}</p>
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
      <Button variant="primary" className="w-full min-h-12" loading={submitting} onClick={onConfirm}>
        Confirm booking
      </Button>
    </Card>
  );
}

/** AirReview-inspired review-and-confirm booking page calling POST /api/events/:id/book. */
export function CheckoutPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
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
      <div className="mx-auto max-w-[1120px] space-y-5">
        <Link to={`/events/${id}`} className="inline-block text-14 font-semibold text-brand no-underline hover:underline">
          ← Back to event
        </Link>
        <PageTitle className="text-30">Review and confirm</PageTitle>
        {loading && <CheckoutSkeleton />}
        {error && <ErrorBanner message={error.message || 'Could not load event.'} onRetry={reload} />}
        {!loading && !error && event && (
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-3 items-start">
            <CheckoutLeft user={user} />
            <CheckoutSummary event={event} tickets={tickets} onTicketsChange={setTickets} submitting={submitting} submitError={submitError} onConfirm={onConfirm} />
          </div>
        )}
      </div>
    </UserLayout>
  );
}
