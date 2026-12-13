import { formatCount, formatEventDate, formatPrice, initials } from '../lib/format.js';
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
    checkInOpen: Boolean(raw.check_in_open),
    checkInStartedAt: raw.check_in_started_at || null,
    lowSeats: isLowSeats({ seatsLeft, capacity, status }),
    initials: initials(raw.name),
    images: Array.isArray(raw.images) ? raw.images : [],
  };
}

function mapAdminBooking(raw, now) {
  const ev = raw.event || {};
  const ts = raw.booked_at || raw.created_at || ev.starts_at || now.toISOString();
  const { day, time } = formatEventDate(ts, now);
  const qty = Number(raw.tickets ?? raw.quantity ?? 1);
  const total = Number(raw.total_price ?? 0);
  const unitPrice = raw.unit_price != null ? Number(raw.unit_price) : (qty > 0 ? total / qty : 0);
  const checkedInAt = raw.checked_in_at || null;
  const ci = checkedInAt ? formatEventDate(checkedInAt, now) : null;
  return {
    id: String(raw.id),
    reference: raw.reference || `EVT-${raw.id}`,
    eventId: String(ev.id || raw.event_id || ''),
    eventName: ev.name || 'Event',
    guestName: raw.user_name || 'Prem',
    guestEmail: raw.user_email || '',
    quantity: qty,
    tickets: qty,
    unitPrice,
    total,
    status: raw.status === 'cancelled' ? 'cancelled' : 'confirmed',
    checkedInAt,
    checkedInLabel: ci ? ci.time : '—',
    checkedInDetail: ci ? `Checked in${raw.checked_in_gate ? ` · ${raw.checked_in_gate}` : ''}` : '',
    checkedInTime: ci ? `${ci.day}, ${ci.time}` : '',
    createdAt: raw.booked_at || raw.created_at || '',
    bookedLabel: `${day}, ${time}`,
    paymentProvider: raw.payment_provider || '',
    paymentOrderId: raw.payment_order_id || '',
    paymentId: raw.payment_id || '',
    paymentStatus: raw.payment_status || (total === 0 ? 'free' : ''),
    dayLabel: day,
    timeLabel: time,
  };
}

function formatRelTime(iso, now) {
  const diffSec = Math.max(0, Math.floor((now.getTime() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return 'Just now';
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

function formatDayGroup(iso, now) {
  const d = new Date(iso);
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfItem = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const dayDiff = Math.round((startOfToday.getTime() - startOfItem.getTime()) / 86400000);
  if (dayDiff === 0) return 'Today';
  if (dayDiff === 1) return 'Yesterday';
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function mapActivityItem(raw, now) {
  const ts = raw.timestamp || now.toISOString();
  const rel = formatRelTime(ts, now);
  return {
    id: String(raw.id),
    type: raw.type || 'booking',
    group: formatDayGroup(ts, now),
    actor: raw.actor || 'Guest',
    actorEmail: raw.actorEmail || '',
    action: raw.action || '',
    target: raw.target || '',
    detail: raw.detail || '',
    detailMobile: raw.detail || '',
    badge: raw.badge || 'Activity',
    tone: raw.tone || 'ok',
    relTime: rel,
    relTimeMobile: rel,
    clockTime: new Date(ts).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }),
    timestamp: ts,
    eventId: raw.eventId || '',
    reference: raw.reference || '',
  };
}

function toLocalYmd(dateLike) {
  const d = dateLike instanceof Date ? dateLike : new Date(dateLike);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function buildBookingSeries(bookings, now) {
  const byDay = new Map();
  for (const b of bookings) {
    if (b.status !== 'confirmed' || !b.createdAt) continue;
    const key = toLocalYmd(b.createdAt);
    if (!key) continue;
    const prev = byDay.get(key) || { tickets: 0, revenue: 0 };
    prev.tickets += b.quantity;
    prev.revenue += b.total;
    byDay.set(key, prev);
  }
  const days = [];
  for (let i = 20; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
    const key = toLocalYmd(d);
    const entry = byDay.get(key) || { tickets: 0, revenue: 0 };
    days.push({
      label: d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
      fullDate: d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }),
      online: entry.tickets,
      revenue: entry.revenue,
    });
  }
  return days;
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

  async function fetchBookings(now) {
    try {
      const data = await http('/api/admin/bookings', { auth: 'required' });
      const items = Array.isArray(data) ? data : data?.results || [];
      return items.map((b) => mapAdminBooking(b, now));
    } catch {
      try {
        const data = await http('/api/bookings/me', { auth: 'required' });
        const items = Array.isArray(data) ? data : data?.results || [];
        return items.map((b) => mapAdminBooking(b, now));
      } catch {
        return [];
      }
    }
  }

  async function fetchActivity(now, limit = 50) {
    const fallback = {
      summary: { bookingsToday: 0, ticketsToday: 0, cancellations: 0, eventsCreated: 0 },
      items: [],
    };
    try {
      const data = await http(`/api/admin/activity?limit=${limit}`, { auth: 'required' });
      return {
        summary: data?.summary || fallback.summary,
        items: (data?.items || []).map((item) => mapActivityItem(item, now)),
      };
    } catch {
      return fallback;
    }
  }

  return {
    async overview() {
      const now = getNow();
      const [events, bookings, activityFeed] = await Promise.all([
        fetchAllEvents(now),
        fetchBookings(now),
        fetchActivity(now, 10),
      ]);
      const upcoming = events.filter((e) => e.status === 'upcoming');
      const totalSeats = events.reduce((sum, e) => sum + e.seatsLeft, 0);
      const soldOut = events.filter((e) => e.status === 'sold_out').length;
      const liveEvent = events.find((e) => e.checkInOpen) || null;
      const featuredEvent = liveEvent || upcoming[0] || events[0] || null;
      const isLive = Boolean(liveEvent);
      const confirmedBookings = bookings.filter((b) => b.status === 'confirmed');
      const featuredBookings = featuredEvent
        ? confirmedBookings.filter((b) => String(b.eventId) === String(featuredEvent.id))
        : [];
      const soldTickets = featuredBookings.reduce((sum, b) => sum + b.quantity, 0);
      const checkedInTickets = featuredBookings
        .filter((b) => b.checkedInAt)
        .reduce((sum, b) => sum + b.quantity, 0);
      const stillToArrive = Math.max(0, soldTickets - checkedInTickets);
      const percent = soldTickets > 0 ? Math.round((checkedInTickets / soldTickets) * 100) : 0;
      const nowMs = now.getTime();
      const recentScans = featuredBookings
        .filter((b) => b.checkedInAt && nowMs - new Date(b.checkedInAt).getTime() <= 15 * 60000)
        .reduce((sum, b) => sum + b.quantity, 0);
      const scanRate = isLive && recentScans > 0 ? `${Math.max(1, Math.round(recentScans / 15))} / min` : '0 / min';
      const statusLabel = !featuredEvent
        ? 'No events'
        : isLive
          ? 'Check-in open'
          : `Opens ${featuredEvent.dayLabel}`;
      const series = buildBookingSeries(bookings, now);
      const confirmedTickets = confirmedBookings.reduce((s, b) => s + b.quantity, 0);
      return {
        mobileDateLabel: now.toLocaleDateString('en-IN', {
          weekday: 'short',
          day: 'numeric',
          month: 'short',
        }),
        stats: [
          { label: 'Total events', value: formatCount(events.length), caption: `${upcoming.length} upcoming` },
          { label: 'Upcoming events', value: formatCount(upcoming.length), caption: 'Active in catalog' },
          { label: 'Seats available', value: formatCount(totalSeats), caption: 'Across all events' },
          { label: 'Sold out', value: formatCount(soldOut), caption: 'Events at 0 seats' },
        ],
        weeklyBookings: {
          totalLabel: formatCount(confirmedTickets),
          deltaLabel: '',
          caption: 'Live confirmed tickets',
          values: series.map((d) => d.online),
          mobileY: series.slice(-7).map((d) => d.online),
          series,
        },
        happeningNow: {
          eventId: featuredEvent?.id || null,
          isLive,
          eyebrow: isLive ? 'Happening now' : 'Next up',
          statusLabel,
          statusTone: isLive ? 'ok' : 'neutral',
          eventName: featuredEvent?.name || 'No upcoming events',
          venueLabel: featuredEvent
            ? `${featuredEvent.venue}${featuredEvent.city ? ` · ${featuredEvent.city}` : ''} · ${featuredEvent.dayLabel}, ${featuredEvent.timeLabel}`
            : 'Schedule an event to start tracking',
          checkedIn: checkedInTickets,
          capacity: soldTickets,
          totalCapacity: featuredEvent?.capacity || 0,
          percent,
          stillToArrive,
          scanRate,
          rejected: 0,
          gates: [],
          ctaLabel: isLive ? 'Open gate check-in' : 'Start gate check-in',
        },
        activity: activityFeed.items.slice(0, 6),
        activitySummary: {
          bookingsToday: activityFeed.summary.bookingsToday ?? confirmedTickets,
          cancellations: activityFeed.summary.cancellations ?? bookings.filter((b) => b.status === 'cancelled').length,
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
        const [raw, images] = await Promise.all([
          http(`/api/events/${id}`, { auth: 'optional' }),
          http(`/api/events/${id}/images`, { auth: 'optional' }).catch(() => []),
        ]);
        return mapAdminEvent({ ...raw, images: Array.isArray(images) ? images : [] }, now);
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
          body: { seats: Number(n) },
          auth: 'required',
        });
        return mapAdminEvent(updated, now);
      },
      async setCheckIn(id, open = true, now = getNow()) {
        const res = await http(`/api/events/${id}/check-in`, {
          method: 'POST',
          body: { open: Boolean(open) },
          auth: 'required',
        });
        return {
          event: mapAdminEvent(res.event, now),
          notifiedUsers: Number(res.notified_users ?? 0),
        };
      },
      async uploadImage(id, file) {
        const fd = new FormData();
        fd.append('image', file);
        return http(`/api/events/${id}/images`, {
          method: 'POST',
          body: fd,
          auth: 'required',
        });
      },
      async setCoverImage(id, imageId) {
        return http(`/api/events/${id}/images/${imageId}/cover`, {
          method: 'POST',
          body: {},
          auth: 'required',
        });
      },
      async deleteImage(id, imageId) {
        await http(`/api/events/${id}/images/${imageId}`, {
          method: 'DELETE',
          auth: 'required',
        });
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
      async list({ search = '', status = '', eventId = '' } = {}) {
        const q = search.trim().toLowerCase();
        const rows = await fetchBookings(getNow());
        return rows.filter((b) => {
          if (status && b.status !== status) return false;
          if (eventId && b.eventId !== eventId) return false;
          if (q && !`${b.reference} ${b.eventName} ${b.guestName}`.toLowerCase().includes(q)) return false;
          return true;
        });
      },
      async counts({ search = '', eventId = '' } = {}) {
        const rows = await this.list({ search, eventId });
        return {
          all: rows.length,
          confirmed: rows.filter((b) => b.status === 'confirmed').length,
          cancelled: rows.filter((b) => b.status === 'cancelled').length,
        };
      },
      async stats() {
        const rows = await fetchBookings(getNow());
        const confirmed = rows.filter((b) => b.status === 'confirmed');
        const cancelled = rows.filter((b) => b.status === 'cancelled');
        const revenue = confirmed.reduce((s, b) => s + b.total, 0);
        return [
          { label: 'Total bookings', value: formatCount(rows.length), caption: 'Live database' },
          { label: 'Confirmed', value: formatCount(confirmed.length), caption: 'Active tickets' },
          { label: 'Cancelled', value: formatCount(cancelled.length), caption: 'Returned seats' },
          { label: 'Revenue', value: formatPrice(revenue), caption: 'Total collected' },
        ];
      },
      async exportCsv() {
        const rows = await fetchBookings(getNow());
        const header = 'Reference,Event,Guest,Qty,Total,Status';
        const lines = rows.map((b) =>
          [b.reference, b.eventName, b.guestName, b.quantity, b.total, b.status]
            .map((v) => `"${String(v).replace(/"/g, '""')}"`)
            .join(',')
        );
        return [header, ...lines].join('\n');
      },
    },
    activity: {
      async list({ limit = 20 } = {}) {
        const res = await fetchActivity(getNow(), limit);
        return res.items;
      },
      async feed({ limit = 60 } = {}) {
        return fetchActivity(getNow(), limit);
      },
    },
    checkin: {
      async summary({ eventId = '' } = {}) {
        const qs = eventId ? `?event_id=${encodeURIComponent(eventId)}` : '';
        const data = await http(`/api/admin/check-in/summary${qs}`, { auth: 'required' });
        const mapTicket = (b) => ({
          id: b.id,
          ref: b.reference,
          guest: b.user_name || b.user_email || 'Guest',
          qty: Number(b.tickets || 1),
          tier: 'Standard',
          event: b.event?.name || 'Event',
          status: b.checked_in_at ? 'used' : b.status === 'cancelled' ? 'cancelled' : 'confirmed',
          checkedInAt: b.checked_in_at || null,
          checkedInGate: b.checked_in_gate || '',
        });
        const recentScans = (data?.recentScans || []).map((b) => ({
          id: b.id,
          guest: b.user_name || b.user_email || 'Guest',
          ref: b.reference,
          qty: Number(b.tickets || 1),
          gate: b.checked_in_gate || 'Gate A',
          time: b.checked_in_at
            ? new Date(b.checked_in_at).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })
            : '',
          status: 'admitted',
        }));
        const gatesRaw = data?.gates || [];
        const maxGate = Math.max(1, ...gatesRaw.map((g) => Number(g.count || 0)));
        return {
          checkedIn: Number(data?.checkedIn ?? 0),
          totalTickets: Number(data?.totalTickets ?? 0),
          stillToArrive: Number(data?.stillToArrive ?? 0),
          percent: Number(data?.percent ?? 0),
          rateLabel: data?.rateLabel || '0 / min',
          byGate: gatesRaw.map((g) => ({
            id: g.gate,
            gate: `Gate ${g.gate}`,
            count: Number(g.count || 0),
            pct: Math.round((Number(g.count || 0) * 100) / maxGate),
          })),
          rejectedTotal: Number(data?.rejectedTotal ?? 0),
          rejected: data?.rejectedBreakdown || [],
          recentScans,
          tickets: (data?.tickets || []).map(mapTicket),
        };
      },
      async scan({ reference, gate = 'Gate A', eventId = '' }) {
        const body = { reference, gate: `Gate ${gate}`.replace(/^Gate Gate /, 'Gate ') };
        if (eventId) body.event_id = eventId;
        try {
          const res = await http('/api/admin/check-in', {
            method: 'POST',
            body,
            auth: 'required',
          });
          const b = res.booking || {};
          return {
            kind: 'valid',
            ref: b.reference || reference,
            guest: b.user_name || b.user_email || 'Guest',
            qty: Number(b.tickets || 1),
            tier: 'Standard',
            event: b.event?.name || 'Event',
            checkedInAt: res.checkedInAt,
            checkedInGate: res.checkedInGate,
          };
        } catch (err) {
          return {
            kind: 'used',
            ref: reference,
            guest: 'Guest',
            qty: 1,
            tier: 'Standard',
            message: err?.message || 'Ticket already used or invalid.',
          };
        }
      },
    },
    payments: {
      async status() {
        try {
          return await http('/api/admin/payments/status', { auth: 'required' });
        } catch {
          return { configured: false, mode: 'unconfigured', keyPrefix: '' };
        }
      },
    },
  };
}

