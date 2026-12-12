import { useEffect, useState } from 'react';
import { formatPrice } from '../../lib/format.js';
import { Button, Input, Modal, Muted } from '../../ui/index.js';

const METHODS = [
  { id: 'upi', label: 'UPI / QR' },
  { id: 'card', label: 'Card' },
  { id: 'netbanking', label: 'Netbanking' },
];

/** Simulated Razorpay checkout popup for completing ticket payment. */
export function RazorpayModal({ open, amount, description, onClose, onSuccess }) {
  const [method, setMethod] = useState('upi');
  const [upiId, setUpiId] = useState('asha@okicici');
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
    <Modal open={open} onClose={onClose} titleId="rzp-title" className="w-[420px]">
      <form onSubmit={handlePay} className="box-border overflow-hidden">
        <div className="bg-ink px-5 py-4 text-surface">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-12 font-semibold text-field">Razorpay Trusted</div>
              <h2 id="rzp-title" className="m-0 mt-0.5 text-16 font-bold text-surface">
                EventHub Tickets
              </h2>
            </div>
            <div className="text-right">
              <div className="text-11 text-field">Payable</div>
              <b className="text-18 text-surface">{formatPrice(amount)}</b>
            </div>
          </div>
          {description && <div className="mt-1.5 truncate text-12 text-field">{description}</div>}
        </div>

        <div className="p-5">
          <div className="mb-3 text-12 font-bold uppercase tracking-wider text-muted">
            Payment method
          </div>
          <div className="grid grid-cols-3 gap-2">
            {METHODS.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMethod(m.id)}
                className={
                  method === m.id
                    ? 'cursor-pointer rounded-8 border border-solid border-brand bg-brand-soft py-2 text-13 font-bold text-brand-ink'
                    : 'cursor-pointer rounded-8 border border-solid border-field bg-surface py-2 text-13 font-medium text-ink-2 hover:bg-canvas-alt'
                }
              >
                {m.label}
              </button>
            ))}
          </div>

          {method === 'upi' && (
            <div className="mt-4">
              <label htmlFor="rzp-upi" className="m-0 mb-1.5 block text-13 font-bold text-ink">
                UPI ID
              </label>
              <Input
                id="rzp-upi"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                placeholder="name@bank"
              />
              <Muted size={12} className="mt-1.5">
                Supports GPay, PhonePe, Paytm &amp; BHIM
              </Muted>
            </div>
          )}

          {method === 'card' && (
            <div className="mt-4 flex flex-col gap-2.5">
              <Input placeholder="4111 •••• •••• 1111" aria-label="Card number" />
              <div className="grid grid-cols-2 gap-2">
                <Input placeholder="MM / YY" aria-label="Expiry" />
                <Input placeholder="CVV" aria-label="CVV" type="password" />
              </div>
            </div>
          )}

          {method === 'netbanking' && (
            <div className="mt-4 grid grid-cols-2 gap-2">
              {['HDFC Bank', 'ICICI Bank', 'SBI', 'Axis Bank'].map((bank) => (
                <div
                  key={bank}
                  className="rounded-8 border border-solid border-line bg-canvas-alt px-3 py-2 text-center text-13 font-semibold text-ink-2"
                >
                  {bank}
                </div>
              ))}
            </div>
          )}

          <div className="mt-5 flex gap-2.5">
            <Button
              type="button"
              variant="ghost"
              onClick={onClose}
              disabled={processing}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button type="submit" disabled={processing} className="flex-[2]">
              {processing ? 'Processing...' : `Pay ${formatPrice(amount)}`}
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
