import { http } from '../../api/http.js';
import { mapBooking } from '../model/bookingModel.js';
import { mapEvent } from '../model/eventModel.js';
import { buildSearchParams, hasServerFilters } from '../model/filters.js';

async function fetchEventCovers(signal) {
  try {
    const map = await http('/api/events/covers', { auth: 'none', signal });
    return map && typeof map === 'object' && !Array.isArray(map) ? map : {};
  } catch {
    return {};
  }
}

function attachCovers(items, covers) {
  if (!Array.isArray(items)) return [];
  return items.map((raw) =>
    mapEvent({ ...raw, cover_image_url: raw.cover_image_url || covers[String(raw.id)] || '' })
  );
}

/** Fetch upcoming (or all) public events without sending an Authorization header. */
export async function listEvents({ includePast = false, signal } = {}) {
  const qs = includePast ? '?include_past=true' : '';
  const [data, covers] = await Promise.all([
    http(`/api/events${qs}`, { auth: 'none', signal }),
    fetchEventCovers(signal),
  ]);
  return attachCovers(data, covers);
}

/** Query public events using server-side search params when active, else listEvents. */
export async function searchEvents(filters, { now = new Date(), signal } = {}) {
  if (!hasServerFilters(filters)) return listEvents({ signal });
  const qs = buildSearchParams(filters, now).toString();
  const [data, covers] = await Promise.all([
    http(`/api/events/search?${qs}`, { auth: 'none', signal }),
    fetchEventCovers(signal),
  ]);
  return attachCovers(data, covers);
}

/** Fetch public event gallery image metadata (best-effort, returns [] on failure). */
export async function listEventImages(eventId, { signal } = {}) {
  try {
    const data = await http(`/api/events/${eventId}/images`, { auth: 'none', signal });
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

/** Fetch public event detail including ordered lineup performers and gallery images. */
export async function getEventDetail(eventId, { signal } = {}) {
  const [data, images] = await Promise.all([
    http(`/api/events/${eventId}`, { auth: 'none', signal }),
    listEventImages(eventId, { signal }),
  ]);
  return { ...mapEvent(data), images };
}

/** Reserve tickets on a free event (requires authenticated user session). */
export async function bookEvent(eventId, tickets) {
  const data = await http(`/api/events/${eventId}/book`, {
    method: 'POST',
    body: { tickets },
    auth: 'required',
  });
  return mapBooking(data);
}

/** Create a Razorpay order for a paid event booking. */
export function createPaymentOrder(eventId, tickets) {
  return http(`/api/events/${eventId}/payment/order`, {
    method: 'POST',
    body: { tickets },
    auth: 'required',
  });
}

/** Verify Razorpay payment signature and create the booking atomically. */
export async function verifyPayment(eventId, payload) {
  const data = await http(`/api/events/${eventId}/payment/verify`, {
    method: 'POST',
    body: payload,
    auth: 'required',
  });
  return mapBooking(data);
}

async function fetchMyCheckins(signal) {
  try {
    const map = await http('/api/bookings/me/checkins', { auth: 'required', signal });
    return map && typeof map === 'object' && !Array.isArray(map) ? map : {};
  } catch {
    return {};
  }
}

/** Fetch the authenticated user's bookings, newest first, with check-in & cover metadata. */
export async function listMyBookings({ signal } = {}) {
  const [data, checkins, covers] = await Promise.all([
    http('/api/bookings/me', { auth: 'required', signal }),
    fetchMyCheckins(signal),
    fetchEventCovers(signal),
  ]);
  if (!Array.isArray(data)) return [];
  return data.map((raw) => {
    const ci = checkins[String(raw.id)] || {};
    const cover = covers[String(raw.event?.id)] || '';
    return mapBooking({
      ...raw,
      checked_in_at: raw.checked_in_at || ci.checkedInAt || null,
      checked_in_gate: raw.checked_in_gate || ci.checkedInGate || '',
      event: { ...raw.event, cover_image_url: raw.event?.cover_image_url || cover },
    });
  });
}

/** Cancel one of the authenticated user's confirmed bookings before event start. */
export async function cancelBooking(bookingId) {
  const data = await http(`/api/bookings/${bookingId}/cancel`, {
    method: 'POST',
    auth: 'required',
  });
  return mapBooking(data);
}

/** Fetch authenticated user's notifications from PostgreSQL. */
export async function listMyNotifications({ signal } = {}) {
  try {
    const data = await http('/api/notifications/me', { auth: 'required', signal });
    return {
      unreadCount: Number(data?.unreadCount ?? 0),
      items: Array.isArray(data?.items) ? data.items : [],
    };
  } catch {
    return { unreadCount: 0, items: [] };
  }
}

/** Mark user's notifications as read. */
export async function markMyNotificationsRead(id) {
  return http('/api/notifications/me/read', {
    method: 'POST',
    body: id ? { id } : {},
    auth: 'required',
  });
}
