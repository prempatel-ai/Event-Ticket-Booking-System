import { useState } from 'react';
import { formatPrice } from '../../lib/format.js';
import { Button, Checkbox, ErrorBanner, Field, Modal, Muted, Select } from '../../ui/index.js';

const REASONS = [
  { value: '', label: 'Select a reason…' },
  { value: 'plans', label: 'Plans changed' },
  { value: 'wrong_date', label: 'Booked wrong date or venue' },
  { value: 'alternative', label: 'Found an alternative' },
  { value: 'other', label: 'Other' },
];

function CancelBookingForm({ booking, submitting, error, onClose, onConfirm }) {
  const [reason, setReason] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const ready = Boolean(reason && confirmed && !submitting);
  const refund = booking.totalPrice === 0 ? 'Free' : formatPrice(booking.totalPrice);

  return (
    <div className="p-6 space-y-4">
      <div className="space-y-1">
        <h2 id="cancel-booking-title" className="m-0 text-18 font-bold text-ink">
          Cancel booking?
        </h2>
        <Muted size={13}>
          {booking.tickets} ticket(s) for <strong>{booking.event.name}</strong> ({booking.reference}) · Refund {refund}
        </Muted>
      </div>
      <Field label="Reason for cancellation" htmlFor="cancel-reason">
        <Select id="cancel-reason" options={REASONS} value={reason} onChange={(e) => setReason(e.target.value)} />
      </Field>
      <Checkbox
        id="cancel-ack"
        checked={confirmed}
        onChange={setConfirmed}
        label="I understand my seats will be released immediately and this cannot be undone."
      />
      {error && <ErrorBanner message={error} />}
      <div className="flex justify-end gap-2.5 pt-2">
        <Button variant="primary" onClick={onClose} disabled={submitting}>Keep booking</Button>
        <Button
          variant="ghost"
          onClick={() => onConfirm(booking.id)}
          disabled={!ready}
          className="text-danger-deep border-danger-edge hover:bg-danger-soft disabled:opacity-45"
        >
          {submitting ? 'Cancelling…' : 'Confirm cancel'}
        </Button>
      </div>
    </div>
  );
}

/** Deliberate 2-step confirmation modal for cancelling a user booking. */
export function CancelBookingModal({ booking, submitting, error, onClose, onConfirm }) {
  return (
    <Modal open={Boolean(booking)} onClose={onClose} titleId="cancel-booking-title">
      {booking && (
        <CancelBookingForm
          key={booking.id}
          booking={booking}
          submitting={submitting}
          error={error}
          onClose={onClose}
          onConfirm={onConfirm}
        />
      )}
    </Modal>
  );
}
