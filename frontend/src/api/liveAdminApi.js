import { formatEventDate, initials } from '../lib/format.js';
import { apiRequest } from './httpClient.js';
import { createMockAdminApi } from './mockAdminApi.js';
import { deriveStatus, isLowSeats } from './status.js';

function mapAdminEvent(raw, now) {
  const seatsLeft = Number(raw.seats_available ?? 0);
  const capacity = Math.max(seatsLeft, Number(raw.capacity ?? seatsLeft));
  const status = deriveStatus(
    { startsAt: raw.starts_at, seatsLeft, isDraft: false },
    now
  );
  const { day, time } = formatEventDate(raw.starts_at, now);
  return {
    id: String(raw.id),
    code: raw.code,
    name: raw.name,
    description: raw.description || '',
    category: raw.category,
    venue: raw.venue,
    streetAddress: raw.street_address || '',
    city: raw.city || '',
    state: raw.state || '',
    startsAt: raw.starts_at,
    dayLabel: day,
    timeLabel: time,
    price: Number(raw.ticket_price || 0),
    capacity,
    seatsLeft,
    bookingsTotal: Number(raw.bookings_total ?? 0),
    status,
    lowSeats: isLowSeats({ seatsLeft, capacity, status }),
    initials: initials(raw.name),
  };
}

function toBackendPayload(payload) {
  const out = {
    name: payload.name,
    description: payload.description || '',
    venue: payload.venue,
    street_address: payload.streetAddress || '',
    city: payload.city || '',
    state: payload.state || '',
    category: payload.category,
    starts_at: payload.startsAt,
    ticket_price: String(payload.price),
  };
  if (payload.code) out.code = payload.code;
  if (payload.seats !== undefined) out.seats_available = Number(payload.seats);
  return out;
}

/** Create the live admin API backed by Django REST endpoints. */
export function createLiveAdminApi(getNow = () => new Date()) {
  const mockFallback = createMockAdminApi(getNow);

  async function fetchAllEvents(now) {
    const data = await apiRequest('/api/events');
    const items = Array.isArray(data) ? data : data?.results || [];
    return items.map((e) => mapAdminEvent(e, now));
  }

  return {
    ...mockFallback,
    async overview() {
      const [base, events] = await Promise.all([mockFallback.overview(), fetchAllEvents(getNow())]);
      return {
        ...base,
        stats: base.stats.map((s, idx) =>
          idx === 0 ? { ...s, value: String(events.length) } : s
        ),
      };
    },
    events: {
      async list({ search = '', category = '', status = '', sort = 'date_asc', now = getNow() } = {}) {
        const q = search.trim().toLowerCase();
        let rows = await fetchAllEvents(now);
        rows = rows.filter((e) => {
          if (category && e.category !== category) return false;
          if (status && e.status !== status) return false;
          if (q && !`${e.name} ${e.venue} ${e.city} ${e.code}`.toLowerCase().includes(q))
            return false;
          return true;
        });
        if (sort === 'date_desc') rows.sort((a, b) => b.startsAt.localeCompare(a.startsAt));
        else if (sort === 'seats_asc') rows.sort((a, b) => a.seatsLeft - b.seatsLeft);
        else rows.sort((a, b) => a.startsAt.localeCompare(b.startsAt));
        return rows;
      },
      async counts({ search = '', category = '', now = getNow() } = {}) {
        const rows = await this.list({ search, category, now });
        return rows.reduce(
          (acc, e) => {
            acc.all += 1;
            acc[e.status] = (acc[e.status] || 0) + 1;
            return acc;
          },
          { all: 0, upcoming: 0, sold_out: 0, started: 0, past: 0 }
        );
      },
      async get(id, now = getNow()) {
        return mapAdminEvent(await apiRequest(`/api/events/${id}`), now);
      },
      async create(payload, now = getNow()) {
        const created = await apiRequest('/api/events', {
          method: 'POST',
          body: JSON.stringify(toBackendPayload(payload)),
        });
        return mapAdminEvent(created, now);
      },
      async update(id, payload, now = getNow()) {
        const updated = await apiRequest(`/api/events/${id}`, {
          method: 'PUT',
          body: JSON.stringify(toBackendPayload(payload)),
        });
        return mapAdminEvent(updated, now);
      },
      async addSeats(id, n, now = getNow()) {
        const updated = await apiRequest(`/api/events/${id}/add-seats`, {
          method: 'POST',
          body: JSON.stringify({ amount: Number(n) }),
        });
        return mapAdminEvent(updated, now);
      },
      async removeSeats(id, n, now = getNow()) {
        return mockFallback.events.removeSeats(id, n, now);
      },
      async remove(id) {
        await apiRequest(`/api/events/${id}`, { method: 'DELETE' });
      },
      async exportCsv(params = {}) {
        const rows = await this.list(params);
        const header = 'Code,Name,Category,Venue,City,Starts At,Price,Seats Left,Status';
        const lines = rows.map((e) =>
          [e.code, e.name, e.category, e.venue, e.city, e.startsAt, e.price, e.seatsLeft, e.status]
            .map((v) => `"${String(v).replace(/"/g, '""')}"`)
            .join(',')
        );
        return [header, ...lines].join('\n');
      },
    },
  };
}
