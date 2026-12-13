import { useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../auth/useAuth.js';
import { useNow } from '../../lib/clock.js';
import { formatEventDate } from '../../lib/format.js';
import { useAsync } from '../../lib/useAsync.js';
import { Card, ErrorBanner, PageTitle, SectionTitle } from '../../ui/index.js';
import { bookEvent, getEventDetail } from '../api/userApi.js';
import { CheckoutHeader } from '../components/checkout/CheckoutHeader.jsx';
import { ComedySelector } from '../components/checkout/ComedySelector.jsx';
import { ConcertSelector } from '../components/checkout/ConcertSelector.jsx';
import { ConferenceSelector } from '../components/checkout/ConferenceSelector.jsx';
import { OrderSummaryCard } from '../components/checkout/OrderSummaryCard.jsx';
import { SeatGridSelector } from '../components/checkout/SeatGridSelector.jsx';
import { SportsSelector } from '../components/checkout/SportsSelector.jsx';
import { CheckoutSkeleton } from '../components/skeletons/CheckoutSkeleton.jsx';

const SELECTORS = { comedy: ComedySelector, concert: ConcertSelector, conference: ConferenceSelector, sports: SportsSelector, theatre: SeatGridSelector, movie: SeatGridSelector };
const parseTickets = (raw) => (Number.isInteger(Number(raw)) && Number(raw) >= 1 ? Number(raw) : 1);

function ReviewStep({ user, event, tickets, summaryLabel }) {
  return (
    <Card className="p-6 rounded-12 space-y-5">
      <SectionTitle className="text-20">Review your booking</SectionTitle>
      <div className="rounded-12 border border-line bg-canvas-alt p-4 space-y-1 text-14">
        <div className="text-12 font-semibold uppercase tracking-wider text-muted">Tickets sent to</div>
        <div className="font-semibold text-ink">{user?.name}</div>
        <div className="text-muted">{user?.email}</div>
      </div>
      <div className="flex items-center justify-between border-t border-line pt-4 text-14">
        <span className="text-muted">Selection</span>
        <span className="font-semibold text-ink">{summaryLabel || `${tickets} ${tickets === 1 ? 'ticket' : 'tickets'}`}</span>
      </div>
      <div className="flex items-center justify-between border-t border-line pt-4 text-14">
        <span className="text-muted">Venue</span>
        <span className="font-semibold text-ink">{event.venue}{event.city ? `, ${event.city}` : ''}</span>
      </div>
    </Card>
  );
}

function CommonQuestions() {
  return (
    <div className="border-t border-line pt-6 space-y-3">
      <SectionTitle className="text-22">Common questions</SectionTitle>
      <details open className="border-b border-line pb-3 text-14">
        <summary className="cursor-pointer font-semibold text-ink py-2">Can I cancel my booking?</summary>
        <p className="m-0 text-muted">Yes. You can cancel anytime from My bookings before the event starts and seats are returned immediately.</p>
      </details>
      <details className="border-b border-line pb-3 text-14">
        <summary className="cursor-pointer font-semibold text-ink py-2">How do I get my ticket?</summary>
        <p className="m-0 text-muted">It appears under My bookings immediately after confirmation. Show your booking reference at the entrance.</p>
      </details>
    </div>
  );
}

function CheckoutBody({ event, user, step, setStep, tickets, setTickets, summaryLabel, setSummaryLabel, submitting, submitError, onConfirm }) {
  const now = useNow();
  const { day, time } = formatEventDate(event.startsAt, now);
  const Selector = SELECTORS[event.category] || ConcertSelector;

  return (
    <>
      <div className="space-y-1.5">
        <div className="text-14 font-semibold text-ink-2">{event.categoryLabel}</div>
        <PageTitle className="text-32 tracking-tight-03">{event.name}</PageTitle>
        <p className="m-0 text-14 text-muted tabular-nums">{day}, {time} at {event.venue}{event.city ? `, ${event.city}` : ''}</p>
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3 items-start">
        <div className="space-y-6 lg:col-span-2">
          {step === 1 ? <Selector event={event} tickets={tickets} onTicketsChange={setTickets} onSummaryChange={setSummaryLabel} /> : <ReviewStep user={user} event={event} tickets={tickets} summaryLabel={summaryLabel} />}
          <CommonQuestions />
        </div>
        <OrderSummaryCard event={event} tickets={tickets} summaryLabel={summaryLabel} step={step} submitting={submitting} submitError={submitError} onReview={() => setStep(2)} onConfirm={onConfirm} onBack={() => setStep(1)} />
      </div>
    </>
  );
}

/** Category-aware Select -> Review -> Confirm booking flow matching Air* specs. */
export function CheckoutPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [tickets, setTickets] = useState(() => parseTickets(searchParams.get('tickets')));
  const [summaryLabel, setSummaryLabel] = useState('');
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
    <div className="min-h-screen bg-surface text-ink">
      <CheckoutHeader eventId={id} step={step} />
      <main className="mx-auto max-w-6xl px-6 py-7 space-y-6">
        {loading && <CheckoutSkeleton />}
        {error && <ErrorBanner message={error.message || 'Could not load event.'} onRetry={reload} />}
        {!loading && !error && event && <CheckoutBody event={event} user={user} step={step} setStep={setStep} tickets={tickets} setTickets={setTickets} summaryLabel={summaryLabel} setSummaryLabel={setSummaryLabel} submitting={submitting} submitError={submitError} onConfirm={onConfirm} />}
      </main>
    </div>
  );
}
