import { formatEventDate, initials } from '../lib/format.js';
import { http } from './http.js';
import { deriveStatus, isLowSeats } from './status.js';

function mapAdminEvent(raw, now) {
  const seatsLeft = Number(raw.seats_available ?? 0);
  const capacity = Math.max(seatsLeft, Number(raw.capacity ?? seatsLeft));
  const status = deriveStatus({ startsAt: raw.starts_at, seatsLeft, isDraft: false }, now);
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

/** Create the live admin API backed exclusively by Django/PostgreSQL endpoints. */
export function createLiveAdminApi(getNow = () => new Date()) {
  async function fetchAllEvents(now) {
    const data = await http('/api/events?include_past=true', { auth: 'optional' });
    const items = Array.isArray(data) ? data : data?.results || [];
    return items.map((e) => mapAdminEvent(e, now));
  }

  return {
    async overview() {
      const now = getNow();
      const events = await fetchAllEvents(now);
      const upcoming = events.filter((e) => e.status === 'upcoming');
      const totalSeats = events.reduce((sum, e) => sum + e.seatsLeft, 0);
      const soldOut = events.filter((e) => e.status === 'sold_out').length;
      const nextEvent = upcoming[0] || events[0] || null;
      return {
        mobileDateLabel: now.toLocaleDateString('en-IN', {
          weekday: 'short',
          day: 'numeric',
          month: 'short',
        }),
        stats: [
          { label: 'Total events', value: String(events.length), caption: `${upcoming.length} upcoming` },
          { label: 'Upcoming events', value: String(upcoming.length), caption: 'Active in catalog' },
          { label: 'Seats available', value: String(totalSeats), caption: 'Across all events' },
          { label: 'Sold out', value: String(soldOut), caption: 'Events at 0 seats' },
        ],
        weeklyBookings: {
          totalLabel: '0',
          deltaLabel: '',
          caption: 'Live database metrics',
          values: [],
          mobileY: [],
          series: [],
        },
        happeningNow: {
          eventName: nextEvent?.name || 'No active events',
          venueLabel: nextEvent ? `${nextEvent.venue}${nextEvent.city ? ` · ${nextEvent.city}` : ''}` : '—',
          checkedIn: 0,
          capacity: nextEvent?.seatsLeft || 0,
          percent: 0,
          stillToArrive: nextEvent?.seatsLeft || 0,
          scanRate: '0 / min',
          rejected: 0,
          gates: [],
        },
        activity: [],
        activitySummary: {
          bookingsToday: 0,
          cancellations: 0,
          seatsAdded: 0,
          rejectedScans: 0,
        },
      };
    },
    events: {
      async list({ search = '', category = '', status = '', sort = 'date_asc', now = getNow() } = {}) {
        const q = search.trim().toLowerCase();
        let rows = await fetchAllEvents(now);
        rows = rows.filter((e) => {
          if (category && e.category !== category) return false;
          if (status && e.status !== status) return false;
          if (q && !`${e.name} ${e.venue} ${e.city} ${e.code}`.toLowerCase().includes(q)) return false;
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
        return mapAdminEvent(await http(`/api/events/${id}`, { auth: 'optional' }), now);
      },
      async create(payload, now = getNow()) {
        const created = await http('/api/events', {
          method: 'POST',
          body: toBackendPayload(payload),
          auth: 'required',
        });
        return mapAdminEvent(created, now);
      },
      async update(id, payload, now = getNow()) {
        const updated = await http(`/api/events/${id}`, {
          method: 'PUT',
          body: toBackendPayload(payload),
          auth: 'required',
        });
        return mapAdminEvent(updated, now);
      },
      async addSeats(id, n, now = getNow()) {
        const updated = await http(`/api/events/${id}/add-seats`, {
          method: 'POST',
          body: { amount: Number(n) },
          auth: 'required',
        });
        return mapAdminEvent(updated, now);
      },
      async removeSeats(id) {
        return this.get(id);
      },
      async remove(id) {
        await http(`/api/events/${id}`, { method: 'DELETE', auth: 'required' });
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
    bookings: {
      async list() {
        return [];
      },
      async counts() {
        return { all: 0, confirmed: 0, cancelled: 0 };
      },
      async stats() {
        return [
          { label: 'Total bookings', value: '0', caption: 'Live database' },
          { label: 'Confirmed', value: '0', caption: 'Active tickets' },
          { label: 'Cancelled', value: '0', caption: 'Refunded seats' },
          { label: 'Revenue', value: '₹0', caption: 'Total collected' },
        ];
      },
      async exportCsv() {
        return 'Reference,Event,Guest,Qty,Total,Status';
      },
    },
    activity: {
      async list() {
        return [];
      },
    },
    checkin: {
      async summary() {
        return { checkedIn: 0, capacity: 0, ratePerMin: 0, gates: [], rejectedBreakdown: [] };
      },
      async scans() {
        return [];
      },
      async scan() {
        return { status: 'error', message: 'Check-in API not enabled on backend yet.' };
      },
    },
  };
}
