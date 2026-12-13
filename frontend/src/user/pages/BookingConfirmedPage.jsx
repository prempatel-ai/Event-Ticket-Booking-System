import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useNow } from '../../lib/clock.js';
import { formatEventDate, formatPrice } from '../../lib/format.js';
import { useAsync } from '../../lib/useAsync.js';
import { Badge, Button, Card, ErrorBanner, Icon, Muted, PageTitle, SectionTitle, TicketQR } from '../../ui/index.js';
import { listMyBookings } from '../api/userApi.js';
import { EventImage } from '../components/EventImage.jsx';
import { TicketSkeleton } from '../components/skeletons/TicketSkeleton.jsx';
import { UserLayout } from '../layout/UserLayout.jsx';

function TicketStatusBadge({ booking, now }) {
  if (booking.status === 'cancelled') return <Badge tone="no">Cancelled</Badge>;
  if (booking.checkedInAt) {
    const ci = formatEventDate(booking.checkedInAt, now);
    return (
      <Badge tone="ps">
        Used · {ci.day}, {ci.time}{booking.checkedInGate ? ` · ${booking.checkedInGate}` : ''}
      </Badge>
    );
  }
  return <Badge tone="ok">Confirmed</Badge>;
}

function ConfirmationHeader({ booking }) {
  const used = Boolean(booking?.checkedInAt);
  const cancelled = booking?.status === 'cancelled';
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div className="flex items-center gap-4">
        <span
          aria-hidden="true"
          className={`w-12 h-12 rounded-full grid place-items-center shrink-0 ${
            cancelled ? 'bg-danger-soft text-danger-deep' : used ? 'bg-brand-soft text-brand' : 'bg-success-soft text-success-ink'
          }`}
        >
          <Icon name={cancelled ? 'xCircle' : 'check'} size={24} />
        </span>
        <div>
          <PageTitle className="text-30">
            {used ? 'Entry pass (Used)' : 'Booking confirmed'}
          </PageTitle>
          <Muted size={14}>
            {used
              ? 'This ticket has been scanned and admitted at the gate.'
              : 'Your ticket has been successfully booked.'}
          </Muted>
        </div>
      </div>
      {booking && (
        <Badge tone={cancelled ? 'no' : used ? 'ps' : 'ok'} className="px-3.5 py-1.5 text-13">
          Booking ID: {booking.reference}
        </Badge>
      )}
    </div>
  );
}

function TicketPassNumbers({ tickets, unit, total }) {
  return (
    <div className="grid grid-cols-3 gap-3 border-t border-line-soft pt-4 text-14">
      <div>
        <Muted size={12}>Tickets</Muted>
        <div className="font-bold text-ink tabular-nums mt-0.5">{tickets}</div>
      </div>
      <div>
        <Muted size={12}>Price each</Muted>
        <div className="font-bold text-ink tabular-nums mt-0.5">{unit}</div>
      </div>
      <div className="text-right">
        <Muted size={12}>Total paid</Muted>
        <div className="font-bold text-ink tabular-nums mt-0.5">{total}</div>
      </div>
    </div>
  );
}

function TicketPassQrStub({ reference, used, cancelled }) {
  const hint = used ? 'Checked in at gate' : cancelled ? 'Booking cancelled' : 'Scan this QR code at the venue';
  return (
    <div className="flex flex-col items-center justify-center gap-3 p-6 bg-canvas-alt/60 border-0 border-t sm:border-t-0 sm:border-l border-dashed border-line text-center">
      <TicketQR value={reference} used={used || cancelled} size={152} />
      <div className="text-14 font-bold tracking-wider text-ink tabular-nums">{reference}</div>
      <Muted size={12}>{hint}</Muted>
    </div>
  );
}

function TicketPassCard({ booking, day, time, total, now }) {
  const used = Boolean(booking.checkedInAt);
  const cancelled = booking.status === 'cancelled';
  const unit = booking.unitPrice === 0 ? 'Free' : formatPrice(booking.unitPrice);

  return (
    <Card padding="none" className="rounded-16 overflow-hidden lg:col-span-2">
      <div className="grid grid-cols-1 sm:grid-cols-3">
        <div className="sm:col-span-2 p-6 space-y-4">
          <EventImage event={booking.event} compact />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <TicketStatusBadge booking={booking} now={now} />
            <span className="text-13 font-bold tracking-wider text-muted tabular-nums">{booking.reference}</span>
          </div>
          <div>
            <h2 className="m-0 text-20 font-bold text-ink">{booking.event.name}</h2>
            <p className="mt-1 mb-0 text-14 text-muted tabular-nums">{day}, {time} · {booking.event.venue}</p>
          </div>
          <TicketPassNumbers tickets={booking.tickets} unit={unit} total={total} />
        </div>
        <TicketPassQrStub reference={booking.reference} used={used} cancelled={cancelled} />
      </div>
    </Card>
  );
}

function PassDetailsList({ reference, booked }) {
  return (
    <div className="space-y-3">
      <SectionTitle>Pass details</SectionTitle>
      <div className="space-y-2 text-13">
        <div className="flex justify-between gap-2">
          <span className="text-muted">Reference</span>
          <span className="font-semibold text-ink tabular-nums">{reference}</span>
        </div>
        {booked && (
          <div className="flex justify-between gap-2">
            <span className="text-muted">Booked on</span>
            <span className="font-medium text-ink tabular-nums">{booked.day}, {booked.time}</span>
          </div>
        )}
        <div className="flex justify-between gap-2">
          <span className="text-muted">Entry gates</span>
          <span className="font-medium text-ink">Open 30 mins prior</span>
        </div>
      </div>
    </div>
  );
}

function ManageSidebar({ booking, now }) {
  const navigate = useNavigate();
  const [copied, setCopied] = useState(false);
  const booked = booking.bookedAt ? formatEventDate(booking.bookedAt, now) : null;

  const copyRef = () => {
    navigator.clipboard?.writeText(booking.reference);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <Card className="p-6 rounded-16 shadow-seg space-y-5">
      <PassDetailsList reference={booking.reference} booked={booked} />
      <div className="flex flex-col gap-2.5 border-t border-line-soft pt-4">
        <Button variant="primary" className="w-full min-h-11 rounded-full" onClick={() => navigate('/bookings')}>
          View my bookings
        </Button>
        <div className="grid grid-cols-2 gap-2.5">
          <Button variant="ghost" size="sm" className="rounded-full" onClick={copyRef}>
            {copied ? 'Copied!' : 'Copy code'}
          </Button>
          <Button variant="ghost" size="sm" className="rounded-full" onClick={() => window.print()}>
            Print pass
          </Button>
        </div>
        <Button variant="ghost" className="w-full min-h-11 rounded-full" onClick={() => navigate('/')}>
          Browse events
        </Button>
      </div>
    </Card>
  );
}

function ConfirmedDetails({ booking }) {
  const now = useNow();
  const { day, time } = formatEventDate(booking.event.startsAt, now);
  const total = booking.totalPrice === 0 ? 'Free' : formatPrice(booking.totalPrice);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3 items-start">
        <TicketPassCard booking={booking} day={day} time={time} total={total} now={now} />
        <ManageSidebar booking={booking} now={now} />
      </div>
      <Card className="px-5 py-3.5 rounded-12 bg-canvas-alt/60 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 text-13 text-muted">
          <Icon name="info" size={16} className="text-brand shrink-0" />
          <span>Need to manage or cancel this pass? You can review all your passes anytime.</span>
        </div>
        <Link to="/bookings" className="text-13 font-semibold text-brand no-underline hover:underline">
          Go to My bookings →
        </Link>
      </Card>
    </div>
  );
}

/** AirTicket confirmation view with scannable QR code, check-in status, and live reload. */
export function BookingConfirmedPage() {
  const { id } = useParams();
  const { state } = useLocation();
  const stateBooking = state?.booking;
  const { data, loading, error, reload } = useAsync(
    () =>
      listMyBookings()
        .then((rows) => rows.find((r) => String(r.id) === String(id)) || stateBooking || null)
        .catch(() => stateBooking || null),
    [id]
  );
  const booking = data || stateBooking;

  return (
    <UserLayout>
      <div className="mx-auto max-w-[1120px] space-y-6">
        <ConfirmationHeader booking={booking} />
        {loading && !booking && <TicketSkeleton />}
        {error && !booking && <ErrorBanner message={error.message || 'Could not load booking.'} onRetry={reload} />}
        {!loading && !error && !booking && <ErrorBanner message="Booking not found." />}
        {booking && <ConfirmedDetails booking={booking} />}
      </div>
    </UserLayout>
  );
}
