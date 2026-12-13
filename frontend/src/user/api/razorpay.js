const RAZORPAY_SCRIPT_SRC = 'https://checkout.razorpay.com/v1/checkout.js';

let scriptPromise = null;

/** Load Razorpay Checkout JS once and resolve to window.Razorpay. */
export function loadRazorpayScript() {
  if (typeof window !== 'undefined' && window.Razorpay) {
    return Promise.resolve(window.Razorpay);
  }
  if (scriptPromise) return scriptPromise;

  scriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = RAZORPAY_SCRIPT_SRC;
    script.async = true;
    script.onload = () => {
      if (window.Razorpay) resolve(window.Razorpay);
      else reject(new Error('Razorpay checkout failed to initialize.'));
    };
    script.onerror = () => {
      scriptPromise = null;
      reject(new Error('Could not load Razorpay checkout. Check your connection.'));
    };
    document.body.appendChild(script);
  });

  return scriptPromise;
}

/** Open Razorpay modal for a server-created order and resolve with payment verification payload. */
export async function openRazorpayCheckout(order) {
  const Razorpay = await loadRazorpayScript();
  return new Promise((resolve, reject) => {
    const rzp = new Razorpay({
      key: order.keyId,
      amount: order.amount,
      currency: order.currency || 'INR',
      name: 'EventHub',
      description: order.description || order.eventName,
      order_id: order.orderId,
      prefill: order.prefill || {},
      theme: { color: '#2563EB' },
      handler: (response) => resolve(response),
      modal: {
        ondismiss: () => reject(new Error('Payment cancelled. You have not been charged.')),
      },
    });
    rzp.on?.('payment.failed', (err) => {
      reject(new Error(err?.error?.description || 'Payment failed. Please try again.'));
    });
    rzp.open();
  });
}
