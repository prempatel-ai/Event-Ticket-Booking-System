/** Hours after `startsAt` before an event transitions from `started` to `past`. */
export const PAST_AFTER_HOURS = 24;

/**
 * Derive the admin display status of an event from its start time, seats, and draft flag.
 * @param {{ startsAt: string | Date, seatsLeft: number, isDraft?: boolean }} event
 * @param {Date} [now]
 * @returns {'draft' | 'past' | 'started' | 'sold_out' | 'upcoming'}
 */
export function deriveStatus({ startsAt, seatsLeft, isDraft = false }, now = new Date()) {
  if (isDraft) return 'draft';
  const startMs = new Date(startsAt).getTime();
  const nowMs = new Date(now).getTime();
  if (startMs + PAST_AFTER_HOURS * 3600_000 <= nowMs) return 'past';
  if (startMs <= nowMs) return 'started';
  if (seatsLeft === 0) return 'sold_out';
  return 'upcoming';
}

/**
 * Return true when an active/upcoming event has fewer than 10% of seats remaining.
 * @param {{ seatsLeft: number, capacity: number, status: string }} event
 * @returns {boolean}
 */
export function isLowSeats({ seatsLeft, capacity, status }) {
  return seatsLeft > 0 && capacity > 0 && seatsLeft / capacity < 0.1 && status !== 'past';
}
