const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * Format an integer or decimal rupee price without fractional digits (e.g. `₹1,200`).
 * @param {number} amount
 * @returns {string}
 */
export function formatPrice(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: import.meta.env.VITE_CURRENCY || 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * Format an integer count with grouping separators (e.g. `1,840`).
 * @param {number} value
 * @returns {string}
 */
export function formatCount(value) {
  return new Intl.NumberFormat('en-IN').format(value);
}

/**
 * Format an event start timestamp into `{ day, time }` in UTC.
 * Returns `day: "Today"` only when `startsAt` is on the same UTC calendar day as `now` and already started.
 * @param {string | Date} startsAt
 * @param {Date} [now]
 * @returns {{ day: string, time: string }}
 */
export function formatEventDate(startsAt, now = new Date()) {
  const d = new Date(startsAt);
  const n = new Date(now);
  const sameUtcDay =
    d.getUTCFullYear() === n.getUTCFullYear() &&
    d.getUTCMonth() === n.getUTCMonth() &&
    d.getUTCDate() === n.getUTCDate();
  const started = d.getTime() <= n.getTime();
  const day = sameUtcDay && started ? 'Today' : `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
  const hours = d.getUTCHours();
  const minutes = String(d.getUTCMinutes()).padStart(2, '0');
  const period = hours >= 12 ? 'PM' : 'AM';
  const h12 = hours % 12 || 12;
  return { day, time: `${h12}:${minutes} ${period}` };
}

/**
 * Return 2-letter uppercase initials from an event name.
 * @param {string} name
 * @returns {string}
 */
export function initials(name) {
  const words = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length >= 2) return `${words[0][0]}${words[1][0]}`.toUpperCase();
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return 'EV';
}

/**
 * Format pagination summary with an en dash (`Showing 1–5 of 12 events`).
 * @param {number} start
 * @param {number} end
 * @param {number} total
 * @returns {string}
 */
export function formatRange(start, end, total) {
  return `Showing ${start}–${end} of ${total} events`;
}
