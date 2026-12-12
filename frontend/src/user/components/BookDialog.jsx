import { useEffect, useState } from 'react';
import { formatPrice } from '../../lib/format.js';
import { Button, Icon, Modal, Muted } from '../../ui/index.js';
import { RazorpayModal } from './RazorpayModal.jsx';

/** Booking confirmation modal matching UBookDialog.dc.html. */
export function BookDialog({ event, onClose, onConfirm }) {
  const [qty, setQty] = useState(2);
  const [payOpen, setPayOpen] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (event) {
      setQty(Math.min(2, Math.max(1, event.seatsLeft)));
      setPayOpen(false);
      setError('');
    }
  }, [event]);

  if (!event) return null;

  const maxQty = Math.min(10, event.seatsLeft);
  const total = event.price * qty;

  async function handlePaymentSuccess() {
    try {
      await onConfirm(event, qty);
      setPayOpen(false);
      onClose();
    } catch (err) {
      setPayOpen(false);
      setError(err?.message || 'Booking failed');
    }
  }

  return (
    <Modal open={Boolean(event)} onClose={onClose} titleId="book-dialog-title">
      <div aria-label="Book tickets" className="box-border p-6">
        <div className="flex items-start justify-between">
          <h2 id="book-dialog-title" className="m-0 text-20 font-bold text-ink">
            Book tickets
          </h2>
          <Button variant="ghost" onClick={onClose} aria-label="Close" className="w-11 px-0">
            <Icon name="close" size={18} />
          </Button>
        </div>

        <div className="mt-4 flex items-center gap-3.5 rounded-12 border border-solid border-line p-3.5">
          <div className="grid h-[56px] w-[56px] shrink-0 place-items-center rounded-10 bg-brand-soft text-brand-ink">
            <Icon name="calendar" size={24} />
          </div>
          <div>
            <b className="text-15 text-ink">{event.name}</b>
            <Muted size={13}>
              {event.venue} · {event.city}
            </Muted>
            <div className="mt-0.5 text-13 font-semibold text-ink">{event.dateLabel}</div>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between">
          <div>
            <b className="text-14 text-ink">How many tickets?</b>
            <Muted size={13}>Up to 10 per booking · {event.seatsLeft} seats left</Muted>
          </div>
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              aria-label="Fewer"
              disabled={qty <= 1}
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              className="w-11 px-0 text-20"
            >
              −
            </Button>
            <b className="min-w-[24px] text-center text-20 text-ink">{qty}</b>
            <Button
              variant="ghost"
              aria-label="More"
              disabled={qty >= maxQty}
              onClick={() => setQty((q) => Math.min(maxQty, q + 1))}
              className="w-11 px-0 text-20"
            >
              +
            </Button>
          </div>
        </div>

        <div className="mt-5 border-0 border-t border-solid border-line-soft pt-4 text-14">
          <div className="flex justify-between">
            <Muted>Ticket price</Muted>
            <span>{formatPrice(event.price)}</span>
          </div>
          <div className="mt-2 flex justify-between">
            <Muted>Tickets</Muted>
            <span>× {qty}</span>
          </div>
          <div className="mt-3 flex justify-between border-0 border-t border-solid border-line-soft pt-3 text-18">
            <b>Total</b>
            <b>{formatPrice(total)}</b>
          </div>
          <Muted size={13} className="mt-1.5">
            No booking fees. The price is locked when you confirm.
          </Muted>
        </div>

        <div className="mt-4 rounded-10 bg-neutral-soft p-3 text-13 text-muted">
          You can cancel any time before the event starts. Booking closes when it begins.
        </div>

        {error && <div className="mt-3 text-13 text-danger">{error}</div>}

        <div className="mt-5 flex gap-3">
          <Button variant="ghost" onClick={onClose} className="flex-1">
            Cancel
          </Button>
          <Button onClick={() => setPayOpen(true)} className="flex-[2]">
            Confirm booking · {formatPrice(total)}
          </Button>
        </div>
      </div>
      <RazorpayModal
        open={payOpen}
        amount={total}
        description={`${event.name} · ${qty} ticket${qty > 1 ? 's' : ''}`}
        onClose={() => setPayOpen(false)}
        onSuccess={handlePaymentSuccess}
      />
    </Modal>
  );
}
