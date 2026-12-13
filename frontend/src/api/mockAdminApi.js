import { ApiError } from './ApiError.js';
import { DESIGN_BOOKINGS, DESIGN_BOOKING_STATS } from './fixtures/bookingsSample.js';
import { createMockStore, toAdminEvent } from './mockStore.js';

const VALID_CATEGORIES = new Set(['concert', 'conference', 'sports', 'theatre', 'comedy', 'movie']);

function checkMaxLen(fields, payload, key, max) {
  if (payload[key] !== undefined && String(payload[key]).trim().length > max) {
    fields[key] = [`Ensure this field has no more than ${max} characters.`];
  }
}

function validateUpdate(payload) {
  const fields = {};
  for (const [key, label] of [
    ['name', 'Name'],
    ['venue', 'Venue'],
  ]) {
    const v = String(payload[key] ?? '').trim();
    if (!v) fields[key] = [`${label} is required.`];
    else if (v.length > 200) fields[key] = ['Ensure this field has no more than 200 characters.'];
  }
  checkMaxLen(fields, payload, 'city', 100);
  checkMaxLen(fields, payload, 'state', 100);
  checkMaxLen(fields, payload, 'description', 500);
  checkMaxLen(fields, payload, 'streetAddress', 200);
  if (!VALID_CATEGORIES.has(payload.category)) fields.category = ['Select a valid category.'];
  const dt = new Date(payload.startsAt);
  if (!payload.startsAt || Number.isNaN(dt.getTime())) {
    fields.startsAt = ['Enter a valid date and time.'];
  }
  const price = Number(payload.price);
  if (
    !Number.isFinite(price) ||
    price < 0 ||
    price > 99999999.99 ||
    Math.round(price * 100) !== price * 100
  ) {
    fields.ticket_price = ['Enter a valid price up to 99,999,999.99.'];
  }
  if (Object.keys(fields).length > 0) {
    throw new ApiError(400, 'validation_error', 'Validation failed.', fields);
  }
}

function escapeCsv(val) {
  const s = String(val ?? '');
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function sortEvents(list, sort = 'date_asc') {
  const items = [...list];
  if (sort === 'name_asc') return items.sort((a, b) => a.name.localeCompare(b.name));
  if (sort === 'seats_asc') return items.sort((a, b) => a.seatsLeft - b.seatsLeft);
  if (sort === 'price_desc') return items.sort((a, b) => b.price - a.price);
  if (sort === 'date_desc') {
    return items.sort((a, b) => new Date(b.startsAt).getTime() - new Date(a.startsAt).getTime());
  }
  return items.sort((a, b) => {
    const aPast = a.status === 'past' ? 1 : 0;
    const bPast = b.status === 'past' ? 1 : 0;
    if (aPast !== bPast) return aPast - bPast;
    return a.startsAt.slice(0, 10).localeCompare(b.startsAt.slice(0, 10));
  });
}

function filterBase(events, { search = '', category = '' } = {}) {
  const q = search.trim().toLowerCase();
  return events.filter((ev) => {
    if (category && ev.category !== category) return false;
    if (!q) return true;
    return [ev.name, ev.venue, ev.city, ev.code].some((f) => f.toLowerCase().includes(q));
  });
}

function maybeDelay() {
  const ms = Number(import.meta.env.VITE_MOCK_LATENCY_MS || 0);
  return ms > 0 ? new Promise((res) => setTimeout(res, ms)) : Promise.resolve();
}

function applyEventUpdate(raw, payload) {
  raw.name = String(payload.name).trim();
  raw.venue = String(payload.venue).trim();
  raw.city = String(payload.city ?? '').trim();
  raw.state = String(payload.state ?? '').trim();
  raw.category = payload.category;
  raw.startsAt = new Date(payload.startsAt).toISOString();
  raw.price = Number(payload.price);
  if (payload.description !== undefined) raw.description = String(payload.description).trim();
  if (payload.streetAddress !== undefined) raw.streetAddress = String(payload.streetAddress).trim();
}

function makeCreatedEvent(payload, seats, code) {
  return {
    id: `event-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    code,
    name: String(payload.name).trim(),
    category: payload.category,
    venue: String(payload.venue).trim(),
    city: String(payload.city ?? '').trim(),
    state: String(payload.state ?? '').trim(),
    description: String(payload.description ?? '').trim(),
    streetAddress: String(payload.streetAddress ?? '').trim(),
    startsAt: new Date(payload.startsAt).toISOString(),
    price: Number(payload.price),
    seatsLeft: seats,
    capacity: seats,
    bookingsTotal: 0,
    isDraft: Boolean(payload.isDraft),
    coverImage: String(payload.coverImage ?? ''),
    performerCount: Number(payload.performerCount ?? 0),
    images: payload.images ?? [],
    lineup: payload.lineup ?? [],
  };
}

async function createEvent(store, payload, now, getNow) {
  await maybeDelay();
  validateUpdate(payload);
  const fields = {};
  const seats = Number(payload.seats);
  const code = String(payload.code ?? '')
    .trim()
    .toUpperCase();
  if (!Number.isInteger(seats) || seats < 1 || seats > 1_000_000) {
    fields.seats_available = ['Enter a whole number from 1 to 1,000,000.'];
  }
  if (!code || code.length > 32) fields.code = ['Enter a valid event code.'];
  if (store.events.some((event) => event.code.toUpperCase() === code)) {
    fields.code = ['An event with this code already exists.'];
  }
  if (Object.keys(fields).length) {
    throw new ApiError(400, 'validation_error', 'Validation failed.', fields);
  }
  const raw = makeCreatedEvent(payload, seats, code);
  store.events.push(raw);
  return toAdminEvent(raw, now ?? getNow());
}

function buildEventsMutations(store, findRaw, listAll, getNow) {
  return {
    create: (payload, now) => createEvent(store, payload, now, getNow),
    async list(params = {}) {
      await maybeDelay();
      const base = filterBase(listAll(params.now), params);
      const filtered = params.status ? base.filter((e) => e.status === params.status) : base;
      return sortEvents(filtered, params.sort);
    },
    async counts(params = {}) {
      await maybeDelay();
      const base = filterBase(listAll(params.now), params);
      return {
        all: base.length,
        upcoming: base.filter((e) => e.status === 'upcoming').length,
        sold_out: base.filter((e) => e.status === 'sold_out').length,
        started: base.filter((e) => e.status === 'started').length,
        past: base.filter((e) => e.status === 'past').length,
      };
    },
    async get(id, now) {
      await maybeDelay();
      return toAdminEvent(findRaw(id), now ?? getNow());
    },
    async update(id, payload, now) {
      await maybeDelay();
      const raw = findRaw(id);
      validateUpdate(payload);
      applyEventUpdate(raw, payload);
      return toAdminEvent(raw, now ?? getNow());
    },
  };
}

function buildSeatAndDeleteMutations(store, findRaw, getNow) {
  return {
    async addSeats(id, n, now) {
      await maybeDelay();
      const raw = findRaw(id);
      const delta = Number(n);
      if (!Number.isInteger(delta) || delta < 1) {
        throw new ApiError(400, 'validation_error', 'Invalid seat count.', {
          seats: ['Enter a positive integer.'],
        });
      }
      raw.seatsLeft += delta;
      raw.capacity += delta;
      return toAdminEvent(raw, now ?? getNow());
    },
    async removeSeats(id, n, now) {
      await maybeDelay();
      const raw = findRaw(id);
      const delta = Number(n);
      if (raw.seatsLeft - delta < 0) {
        throw new ApiError(409, 'not_enough_seats', 'Not enough seats remaining to undo.');
      }
      raw.seatsLeft -= delta;
      raw.capacity = Math.max(0, raw.capacity - delta);
      return toAdminEvent(raw, now ?? getNow());
    },
    async remove(id) {
      await maybeDelay();
      const raw = findRaw(id);
      if (raw.bookingsTotal > 0) {
        throw new ApiError(
          409,
          'event_has_bookings',
          `${raw.bookingsTotal} bookings exist, so this event can't be deleted.`
        );
      }
      store.events = store.events.filter((e) => e.id !== id);
    },
    async uploadImage(id, file) {
      await maybeDelay();
      const raw = findRaw(id);
      const imgs = raw.images || (raw.images = []);
      const img = {
        id: Date.now(),
        url: URL.createObjectURL ? URL.createObjectURL(file) : '',
        is_cover: imgs.length === 0,
      };
      imgs.push(img);
      return img;
    },
    async setCoverImage(id, imageId) {
      await maybeDelay();
      const raw = findRaw(id);
      raw.images = (raw.images || []).map((im) => ({ ...im, is_cover: im.id === imageId }));
      return raw.images.find((im) => im.id === imageId);
    },
    async deleteImage(id, imageId) {
      await maybeDelay();
      const raw = findRaw(id);
      raw.images = (raw.images || []).filter((im) => im.id !== imageId);
    },
  };
}

function buildExportCsv(listFn) {
  const header = 'Code,Name,Category,Venue,City,State,Starts at,Price,Seats left,Capacity,Status';
  return async (params = {}) => {
    const rows = await listFn(params);
    const lines = rows.map((e) =>
      [
        e.code,
        e.name,
        e.category,
        e.venue,
        e.city,
        e.state,
        e.startsAt,
        e.price,
        e.seatsLeft,
        e.capacity,
        e.status,
      ]
        .map(escapeCsv)
        .join(',')
    );
    return [header, ...lines].join('\n');
  };
}

function filterBookings(list, { search, eventId, range }) {
  const q = (search || '').trim().toLowerCase();
  const maxDays = range === '7d' ? 7 : 30;
  return list.filter((b) => {
    if (eventId && b.eventId !== eventId) return false;
    if (b.daysAgo > maxDays) return false;
    if (!q) return true;
    return [b.reference, b.guestName, b.guestEmail, b.eventName].some((f) =>
      f.toLowerCase().includes(q)
    );
  });
}

function buildExportBookingsCsv(list) {
  return async (params = {}) => {
    const rows = await list(params);
    const header = 'reference,guest_name,guest_email,event,tickets,total,status,booked';
    const lines = rows.map((b) =>
      [
        b.reference,
        b.guestName,
        b.guestEmail,
        b.eventName,
        b.tickets,
        b.total,
        b.status,
        b.bookedLabel,
      ]
        .map(escapeCsv)
        .join(',')
    );
    return [header, ...lines].join('\n');
  };
}

function buildBookingsApi() {
  const list = async (params = {}) => {
    await maybeDelay();
    const base = filterBookings(DESIGN_BOOKINGS, params);
    return params.status ? base.filter((b) => b.status === params.status) : base;
  };
  return {
    list,
    async counts(params = {}) {
      await maybeDelay();
      const base = filterBookings(DESIGN_BOOKINGS, params);
      return {
        all: base.length,
        confirmed: base.filter((b) => b.status === 'confirmed').length,
        cancelled: base.filter((b) => b.status === 'cancelled').length,
      };
    },
    async stats() {
      await maybeDelay();
      return structuredClone(DESIGN_BOOKING_STATS);
    },
    exportCsv: buildExportBookingsCsv(list),
  };
}

/**
 * Create an isolated mock admin API instance backed by an in-memory store.
 * @param {() => Date} [getNow]
 */
export function createMockAdminApi(getNow = () => new Date()) {
  const store = createMockStore();
  const findRaw = (id) => {
    const ev = store.events.find((item) => item.id === id);
    if (!ev) throw new ApiError(404, 'not_found', 'Event not found.');
    return ev;
  };
  const listAll = (now) => store.events.map((ev) => toAdminEvent(ev, now ?? getNow()));
  const eventsBase = {
    ...buildEventsMutations(store, findRaw, listAll, getNow),
    ...buildSeatAndDeleteMutations(store, findRaw, getNow),
  };

  return {
    async overview() {
      await maybeDelay();
      return structuredClone(store.overview);
    },
    events: { ...eventsBase, exportCsv: buildExportCsv(eventsBase.list) },
    bookings: buildBookingsApi(),
    activity: {
      async list({ limit = 20 } = {}) {
        await maybeDelay();
        return structuredClone(store.overview.activity || []).slice(0, limit);
      },
      async feed({ limit = 60 } = {}) {
        await maybeDelay();
        const items = structuredClone(store.overview.activity || []).slice(0, limit);
        const s = store.overview.activitySummary || {};
        return {
          summary: {
            bookingsToday: s.bookingsToday ?? 0,
            ticketsToday: s.bookingsToday ?? 0,
            cancellations: s.cancellations ?? 0,
            eventsCreated: items.filter((i) => i.type === 'event').length,
          },
          items,
        };
      },
    },
  };
}
