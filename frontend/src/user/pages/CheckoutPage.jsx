import { useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../auth/useAuth.js';
import { useNow } from '../../lib/clock.js';
import { formatEventDate, formatPrice, initials } from '../../lib/format.js';
import { useAsync } from '../../lib/useAsync.js';
import { Avatar, Badge, Card, ErrorBanner, Icon, PageTitle, SectionTitle } from '../../ui/index.js';
import { bookEvent, createPaymentOrder, getEventDetail, verifyPayment } from '../api/userApi.js';
import { openRazorpayCheckout } from '../api/razorpay.js';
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

function ReviewStep({ user, event, tickets, summaryLabel, day, time }) {
  const total = event.price === 0 ? 'Free' : formatPrice(event.price * tickets);
  const rows = [
    { label: 'Selection', value: summaryLabel || `${tickets} ${tickets === 1 ? 'ticket' : 'tickets'}` },
    { label: 'Date & time', value: `${day}, ${time}` },
    { label: 'Venue', value: `${event.venue}${event.city ? `, ${event.city}` : ''}` },
    { label: 'Total', value: total },
  ];
  return (
    <Card className="p-6 rounded-12 space-y-5">
      <div className="flex items-center justify-between gap-3">
        <SectionTitle className="text-20">Review your booking</SectionTitle>
        <Badge tone="ok">Instant QR pass</Badge>
      </div>
      <div className="flex items-center gap-3.5 rounded-12 border border-solid border-line bg-canvas-alt p-4">
        <Avatar initials={initials(user?.name || user?.email || 'U')} size={40} />
        <div className="min-w-0 flex-1">
          <div className="text-11 font-semibold uppercase tracking-wider text-muted">Tickets sent to</div>
          <div className="text-14 font-semibold text-ink truncate">{user?.name || 'Guest'}</div>
          <div className="text-13 text-muted truncate">{user?.email}</div>
        </div>
      </div>
      <div className="divide-y divide-line-soft border-t border-line-soft">
        {rows.map((r) => (
          <div key={r.label} className="flex items-center justify-between gap-4 py-3.5 text-14">
            <span className="text-muted">{r.label}</span>
            <span className="font-semibold text-ink text-right tabular-nums">{r.value}</span>
          </div>
        ))}
      </div>
    </Card>
  );
}

const FAQS = [
  {
    q: 'Can I cancel my booking?',
    a: 'Yes. You can cancel anytime from My bookings before the event starts and seats are returned immediately.',
    open: true,
  },
  {
    q: 'How do I get my ticket?',
    a: 'Your QR entry pass appears immediately after payment and under My bookings. Show the QR or code at the gate.',
    open: false,
  },
];

function CommonQuestions() {
  return (
    <div className="space-y-3 pt-2">
      <SectionTitle className="text-20">Common questions</SectionTitle>
      <Card padding="none" className="divide-y divide-line-soft rounded-12">
        {FAQS.map((item) => (
          <details key={item.q} open={item.open} className="group px-5 py-3.5 text-14">
            <summary className="flex items-center justify-between gap-3 cursor-pointer list-none font-semibold text-ink [&::-webkit-details-marker]:hidden">
              <span>{item.q}</span>
              <Icon
                name="chevronRight"
                size={16}
                className="text-muted transition-transform group-open:rotate-90 shrink-0"
              />
            </summary>
            <p className="mt-2 mb-0 text-13 text-muted leading-relaxed">{item.a}</p>
          </details>
        ))}
      </Card>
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
          {step === 1 ? <Selector event={event} tickets={tickets} onTicketsChange={setTickets} onSummaryChange={setSummaryLabel} /> : <ReviewStep user={user} event={event} tickets={tickets} summaryLabel={summaryLabel} day={day} time={time} />}
          <CommonQuestions />
        </div>
        <OrderSummaryCard event={event} tickets={tickets} summaryLabel={summaryLabel} step={step} submitting={submitting} submitError={submitError} onReview={() => setStep(2)} onConfirm={onConfirm} onBack={() => setStep(1)} />
      </div>
    </>
  );
}

async function submitCheckout(event, tickets) {
  if (event.price === 0) return bookEvent(event.id, tickets);
  const order = await createPaymentOrder(event.id, tickets);
  const payment = await openRazorpayCheckout(order);
  return verifyPayment(event.id, {
    tickets,
    razorpay_order_id: payment.razorpay_order_id,
    razorpay_payment_id: payment.razorpay_payment_id,
    razorpay_signature: payment.razorpay_signature,
  });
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
      const booking = await submitCheckout(event, tickets);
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
