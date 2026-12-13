import { http } from '../../api/http.js';
import { mapBooking } from '../model/bookingModel.js';
import { mapEvent } from '../model/eventModel.js';
import { buildSearchParams, hasServerFilters } from '../model/filters.js';

/** Fetch upcoming (or all) public events without sending an Authorization header. */
export async function listEvents({ includePast = false, signal } = {}) {
  const qs = includePast ? '?include_past=true' : '';
  const data = await http(`/api/events${qs}`, { auth: 'none', signal });
  return Array.isArray(data) ? data.map(mapEvent) : [];
}

/** Query public events using server-side search params when active, else listEvents. */
export async function searchEvents(filters, { now = new Date(), signal } = {}) {
  if (!hasServerFilters(filters)) return listEvents({ signal });
  const qs = buildSearchParams(filters, now).toString();
  const data = await http(`/api/events/search?${qs}`, { auth: 'none', signal });
  return Array.isArray(data) ? data.map(mapEvent) : [];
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

/** Reserve tickets on an event (requires authenticated user session). */
export async function bookEvent(eventId, tickets) {
  const data = await http(`/api/events/${eventId}/book`, {
    method: 'POST',
    body: { tickets },
    auth: 'required',
  });
  return mapBooking(data);
}

/** Fetch the authenticated user's bookings, newest first. */
export async function listMyBookings({ signal } = {}) {
  const data = await http('/api/bookings/me', { auth: 'required', signal });
  return Array.isArray(data) ? data.map(mapBooking) : [];
}

/** Cancel one of the authenticated user's confirmed bookings before event start. */
export async function cancelBooking(bookingId) {
  const data = await http(`/api/bookings/${bookingId}/cancel`, {
    method: 'POST',
    auth: 'required',
  });
  return mapBooking(data);
}
