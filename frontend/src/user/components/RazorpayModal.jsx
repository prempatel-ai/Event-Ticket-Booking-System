import { useEffect, useState } from 'react';
import { formatPrice } from '../../lib/format.js';
import { Button, Icon, Modal, Muted } from '../../ui/index.js';

const METHODS = [
  { id: 'card', title: 'Credit / Debit Card', sub: 'Visa, Mastercard, Rupay & more', badge: 'VISA · MC' },
  { id: 'upi', title: 'UPI', sub: 'Pay via any UPI app', badge: 'GPay · PhonePe' },
  { id: 'wallets', title: 'Wallets', sub: 'Paytm, PhonePe, Amazon Pay & more', badge: 'Wallets' },
  { id: 'netbanking', title: 'Net Banking', sub: 'All major banks', badge: 'IMPS / NEFT' },
  { id: 'bnpl', title: 'BNPL', sub: 'Buy Now, Pay Later', badge: 'Simpl · FlexPay' },
];

/** Two-column production-style checkout modal. */
export function RazorpayModal({ open, amount, description, onClose, onSuccess }) {
  const [method, setMethod] = useState('upi');
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    if (open) setProcessing(false);
  }, [open]);

  if (!open) return null;

  async function handlePay(e) {
    e.preventDefault();
    if (processing) return;
    setProcessing(true);
    try {
      await onSuccess();
    } finally {
      setProcessing(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} titleId="rzp-title" className="w-[780px]">
      <form
        onSubmit={handlePay}
        className="box-border grid grid-cols-1 overflow-hidden md:grid-cols-[290px_1fr]"
      >
        <div className="flex flex-col justify-between border-0 border-b border-solid border-line bg-canvas-alt p-6 md:border-b-0 md:border-r">
          <div>
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-10 bg-brand-soft text-brand-ink">
                <Icon name="calendar" size={20} />
              </span>
              <div>
                <b className="text-15 text-ink">Event Booking</b>
                <Muted size={12}>Book your spot for an amazing experience!</Muted>
              </div>
            </div>

            <div className="mt-6 text-15 font-bold text-ink">Order Summary</div>
            <div className="mt-3 rounded-10 border border-solid border-line bg-surface p-3 text-13 font-medium text-ink">
              {description || 'Event Tickets'}
            </div>

            <div className="mt-4 flex flex-col gap-2.5 border-0 border-t border-solid border-line-soft pt-4 text-13">
              <div className="flex justify-between">
                <Muted size={13}>Tickets</Muted>
                <span className="font-semibold text-ink">{formatPrice(amount)}</span>
              </div>
              <div className="flex justify-between">
                <Muted size={13}>Convenience Fee</Muted>
                <span className="font-semibold text-ink">₹0</span>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between rounded-10 bg-brand-soft px-3.5 py-3">
              <b className="text-14 text-ink">Total Amount</b>
              <b className="text-18 text-brand-ink">{formatPrice(amount)}</b>
            </div>
          </div>

          <Muted size={12} className="mt-6 text-center">
            Your payment is 100% secure
          </Muted>
        </div>

        <div className="p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 id="rzp-title" className="m-0 text-18 font-bold text-ink">
                Choose Payment Method
              </h2>
              <Muted size={13} className="mt-0.5">
                Select a payment option to complete your booking
              </Muted>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-8 border-0 bg-transparent text-muted hover:bg-canvas-alt hover:text-ink"
            >
              <Icon name="close" size={18} />
            </button>
          </div>

          <div className="mt-5 flex flex-col gap-2.5">
            {METHODS.map((m) => {
              const active = method === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMethod(m.id)}
                  className={
                    active
                      ? 'flex w-full cursor-pointer items-center justify-between gap-3 rounded-10 border border-solid border-brand bg-brand-soft/60 px-4 py-3 text-left'
                      : 'flex w-full cursor-pointer items-center justify-between gap-3 rounded-10 border border-solid border-line bg-surface px-4 py-3 text-left hover:bg-canvas-alt'
                  }
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={
                        active
                          ? 'grid h-4 w-4 place-items-center rounded-full border-2 border-solid border-brand'
                          : 'h-4 w-4 rounded-full border border-solid border-field'
                      }
                    >
                      {active && <span className="h-2 w-2 rounded-full bg-brand" />}
                    </span>
                    <div>
                      <div className="text-14 font-bold text-ink">{m.title}</div>
                      <Muted size={12}>{m.sub}</Muted>
                    </div>
                  </div>
                  <span className="text-11 font-semibold text-muted">{m.badge}</span>
                </button>
              );
            })}
          </div>

          <Button type="submit" disabled={processing} className="mt-5 w-full">
            {processing ? 'Processing...' : `Pay ${formatPrice(amount)} →`}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
