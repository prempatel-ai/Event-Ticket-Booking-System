import { formatPrice } from '../../../lib/format.js';
import { Button, Card, ErrorBanner } from '../../../ui/index.js';
import { EventImage } from '../EventImage.jsx';

/** Sticky Air-style Order summary card for Select and Review checkout steps. */
export function OrderSummaryCard({ event, tickets, summaryLabel, step, submitting, submitError, onReview, onConfirm, onBack }) {
  const unitPrice = event.price === 0 ? 'Free' : formatPrice(event.price);
  const total = event.price === 0 ? 'Free' : formatPrice(event.price * tickets);

  return (
    <Card className="p-6 rounded-12 space-y-4 lg:sticky lg:top-24">
      <EventImage event={event} compact />
      <h2 className="m-0 text-20 font-semibold text-ink">Order summary</h2>
      {summaryLabel && (
        <div className="flex items-center justify-between gap-2 text-14 text-ink">
          <span>{summaryLabel}</span>
          <span className="text-muted tabular-nums">{tickets} {tickets === 1 ? 'ticket' : 'tickets'}</span>
        </div>
      )}
      <div className="flex items-center justify-between gap-2 text-14 text-ink-2 tabular-nums">
        <span>{tickets} × {unitPrice}</span>
        <span>{total}</span>
      </div>
      <div className="flex items-center justify-between border-t border-line pt-3.5">
        <span className="text-15 font-bold text-ink">Total</span>
        <span className="text-28 font-bold text-ink tabular-nums">{total}</span>
      </div>
      {submitError && <ErrorBanner message={submitError} />}
      {step === 1 ? (
        <Button variant="primary" className="w-full min-h-12 text-16" onClick={onReview}>Review booking</Button>
      ) : (
        <div className="space-y-2.5">
          <Button variant="primary" className="w-full min-h-12 text-16" loading={submitting} onClick={onConfirm}>
            {event.price === 0 ? 'Confirm booking' : 'Pay & confirm'}
          </Button>
          <Button variant="ghost" className="w-full min-h-10" disabled={submitting} onClick={onBack}>Edit selection</Button>
        </div>
      )}
      <p className="m-0 text-13 text-muted">
        {event.price === 0 ? 'No payment required for free events.' : 'Secured by Razorpay · UPI, cards & netbanking.'}
      </p>
    </Card>
  );
}
