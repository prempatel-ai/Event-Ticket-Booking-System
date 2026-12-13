const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTH_INDEX = Object.fromEntries(MONTHS.map((m, i) => [m.toLowerCase(), i]));

/**
 * Format an ISO timestamp into `"12 Dec 2026"` (UTC).
 * @param {string} iso
 */
export function formatFormDate(iso) {
  const d = new Date(iso);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

/**
 * Format an ISO timestamp into `"7:00 PM"` (UTC).
 * @param {string} iso
 */
export function formatFormTime(iso) {
  const d = new Date(iso);
  const h = d.getUTCHours();
  const m = String(d.getUTCMinutes()).padStart(2, '0');
  return `${h % 12 || 12}:${m} ${h >= 12 ? 'PM' : 'AM'}`;
}

/**
 * Parse `"12 Dec 2026"`, `"12/12/2026"`, or `"2026-12-12"`.
 * @param {string} raw
 */
export function parseEventDate(raw) {
  const s = String(raw || '').trim();
  const dmyText = s.match(/^(\d{1,2})\s+([A-Za-z]{3})\s+(\d{4})$/);
  if (dmyText) {
    const m = MONTH_INDEX[dmyText[2].toLowerCase()];
    if (m === undefined) return null;
    return validateYmd(Number(dmyText[3]), m, Number(dmyText[1]));
  }
  const slash = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (slash) return validateYmd(Number(slash[3]), Number(slash[2]) - 1, Number(slash[1]));
  const iso = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (iso) return validateYmd(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]));
  return null;
}

function validateYmd(year, month, day) {
  const d = new Date(Date.UTC(year, month, day));
  if (d.getUTCFullYear() !== year || d.getUTCMonth() !== month || d.getUTCDate() !== day) {
    return null;
  }
  return { year, month, day };
}

/**
 * Parse `"7:00 PM"`, `"7 pm"`, or `"19:00"`.
 * @param {string} raw
 */
export function parseEventTime(raw) {
  const s = String(raw || '').trim();
  const ampm = s.match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)$/i);
  if (ampm) {
    const h12 = Number(ampm[1]);
    const min = Number(ampm[2] ?? '0');
    if (h12 < 1 || h12 > 12 || min < 0 || min > 59) return null;
    const isPm = ampm[3].toLowerCase() === 'pm';
    const hours = isPm ? (h12 === 12 ? 12 : h12 + 12) : h12 === 12 ? 0 : h12;
    return { hours, minutes: min };
  }
  const h24 = s.match(/^(\d{1,2}):(\d{2})$/);
  if (h24) {
    const hours = Number(h24[1]);
    const minutes = Number(h24[2]);
    if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;
    return { hours, minutes };
  }
  return null;
}

/**
 * Create initial edit form state from an `AdminEvent`.
 * @param {import('../../api/types.js').AdminEvent} event
 */
export function initEditForm(event) {
  return {
    name: event.name,
    category: event.category,
    venue: event.venue,
    streetAddress: event.streetAddress || '',
    city: event.city || '',
    state: event.state || '',
    description: event.description || '',
    date: formatFormDate(event.startsAt),
    time: formatFormTime(event.startsAt),
    price: String(event.price),
    seatsToAdd: 50,
    seatsTouched: false,
  };
}

/**
 * Validate date/time inputs and merge edited fields with `loadedEvent` so omitted fields persist.
 * @param {import('../../api/types.js').AdminEvent} loadedEvent
 * @param {ReturnType<typeof initEditForm>} form
 */
export function buildUpdatePayload(loadedEvent, form) {
  const errors = {};
  const d = parseEventDate(form.date);
  if (!d) errors.date = 'Enter a date like 12 Dec 2026.';
  const t = parseEventTime(form.time);
  if (!t) errors.time = 'Enter a time like 7:00 PM.';
  if (Object.keys(errors).length > 0) return { errors, payload: null };

  const startsAt = new Date(Date.UTC(d.year, d.month, d.day, t.hours, t.minutes)).toISOString();
  return {
    errors: null,
    payload: {
      name: form.name,
      category: form.category,
      venue: form.venue,
      city: form.city,
      state: form.state,
      startsAt,
      price: Number(form.price),
      description: form.description ?? loadedEvent.description ?? '',
      streetAddress: form.streetAddress ?? loadedEvent.streetAddress ?? '',
    },
  };
}
