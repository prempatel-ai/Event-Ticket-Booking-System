import { formatPrice } from '../../lib/format.js';
import { Badge, Button, Card, Muted, SectionTitle } from '../../ui/index.js';

function DetailRow({ label, value }) {
  return (
    <div className="flex justify-between gap-4 py-3 border-0 border-t border-solid border-line-soft text-14">
      <Muted as="span" className="shrink-0">{label}</Muted>
      <b className="text-right font-semibold text-ink break-all">{value}</b>
    </div>
  );
}

function TimelineStep({ title, time, last = false }) {
  return (
    <div className="flex gap-3">
      <div className="flex flex-col items-center">
        <span className="w-2.5 h-2.5 rounded-full bg-brand mt-1.5" />
        {!last && <span className="w-0.5 flex-1 bg-line my-1" />}
      </div>
      <div className={last ? undefined : 'pb-3.5'}>
        <b className="text-14 font-semibold text-ink">{title}</b>
        <Muted size={13}>{time}</Muted>
      </div>
    </div>
  );
}

function DetailsHeader({ booking }) {
  const isConfirmed = booking.status === 'confirmed';
  return (
    <>
      <div className="flex justify-between items-start gap-3">
        <div>
          <Muted size={13}>Booking</Muted>
          <SectionTitle className="text-20 mt-0.5">{booking.reference}</SectionTitle>
        </div>
        <Badge tone={isConfirmed ? 'ok' : 'ps'}>{isConfirmed ? 'Confirmed' : 'Cancelled'}</Badge>
      </div>
      <div className="mt-3 mb-4">
        <b className="text-14 font-semibold text-ink">{booking.guestName}</b>
        <Muted size={13}>
          {booking.guestEmail} · {booking.eventName}
        </Muted>
      </div>
    </>
  );
}

/**
 * Sticky booking detail inspector panel (no QR code per owner spec).
 * @param {{ booking: object|null, onCopy: (ref: string) => void }} props
 */
function paymentLabel(booking) {
  if (booking.paymentProvider === 'razorpay') {
    return booking.paymentStatus === 'refunded' ? 'Razorpay · Refunded' : 'Razorpay · Paid';
  }
  if (booking.total === 0) return 'Free';
  return 'Direct';
}

export function BookingDetailsPanel({ booking, onCopy }) {
  if (!booking) return null;
  return (
    <Card as="aside" aria-label="Booking details" className="sticky top-6 min-w-0">
      <DetailsHeader booking={booking} />
      <DetailRow label="Tickets" value={booking.tickets} />
      <DetailRow label="Price at booking" value={`${formatPrice(booking.unitPrice)} each`} />
      <DetailRow label="Total" value={formatPrice(booking.total)} />
      <DetailRow label="Payment" value={paymentLabel(booking)} />
      {booking.paymentId && <DetailRow label="Razorpay Payment ID" value={booking.paymentId} />}
      {booking.paymentOrderId && <DetailRow label="Razorpay Order ID" value={booking.paymentOrderId} />}
      <DetailRow label="Booked" value={booking.bookedLabel} />
      <div className="border-0 border-t border-solid border-line-soft pt-4">
        <b className="text-14 font-semibold text-ink block mb-3">Timeline</b>
        <TimelineStep
          title="Booking confirmed"
          time={booking.bookedLabel}
          last={!booking.checkedInDetail}
        />
        {booking.checkedInDetail && (
          <TimelineStep title={booking.checkedInDetail} time={booking.checkedInTime} last />
        )}
      </div>
      <div className="mt-4 bg-neutral-soft rounded-10 p-3 text-13 text-muted">
        Only guests can cancel their own bookings, and only before the event starts.
      </div>
      <Button variant="ghost" fullWidth className="mt-4" onClick={() => onCopy(booking.reference)}>
        Copy reference
      </Button>
    </Card>
  );
}
