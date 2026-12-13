import { Button, ErrorBanner, Modal } from '../../ui/index.js';

/** Confirmation modal for cancelling a user booking. */
export function CancelBookingModal({ booking, submitting, error, onClose, onConfirm }) {
  return (
    <Modal open={Boolean(booking)} onClose={onClose} titleId="cancel-booking-title">
      <div className="p-6 space-y-4">
        <h2 id="cancel-booking-title" className="text-18 font-semibold text-ink">
          Cancel booking?
        </h2>
        <p className="text-14 text-muted">
          Cancel {booking?.tickets} ticket(s) for <strong>{booking?.event.name}</strong> ({booking?.reference})? Seats will be released immediately.
        </p>
        {error && <ErrorBanner message={error} />}
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={onClose} disabled={submitting}>
            Keep booking
          </Button>
          <Button variant="danger" onClick={() => onConfirm(booking.id)} disabled={submitting}>
            {submitting ? 'Cancelling…' : 'Confirm cancel'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
