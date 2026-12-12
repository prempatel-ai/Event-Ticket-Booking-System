import { formatEventDate, formatPrice, initials } from '../lib/format.js';
import { DESIGN_EVENTS, DESIGN_OVERVIEW } from './fixtures/designSample.js';
import { deriveStatus } from './status.js';

/**
 * Convert a raw event record into the UI's `AdminEvent` view-model.
 * @param {Record<string, any>} raw
 * @param {Date} now
 * @returns {import('./types.js').AdminEvent}
 */
export function toAdminEvent(raw, now) {
  const { day, time } = formatEventDate(raw.startsAt, now);
  return {
    ...raw,
    initials: initials(raw.name),
    dayLabel: day,
    timeLabel: time,
    priceLabel: formatPrice(raw.price),
    status: deriveStatus(raw, now),
  };
}

/**
 * Create an isolated in-memory store seeded with a deep clone of the design sample data.
 * @returns {{ events: Record<string, any>[], overview: typeof DESIGN_OVERVIEW }}
 */
export function createMockStore() {
  return {
    events: DESIGN_EVENTS.map((ev) => ({ ...ev })),
    overview: structuredClone(DESIGN_OVERVIEW),
  };
}
