const SEED_EVENTS = [
  {
    id: 'evt-movie-1',
    name: 'Neon Harbor',
    category: 'movie',
    venue: 'PVR Phoenix',
    city: 'Pune',
    dateLabel: 'Today · 5 shows',
    subLabel: 'Shows from 11:00 AM',
    price: 220,
    language: 'English',
    timeSlot: 'morning',
    seatsLeft: 42,
    capacity: 120,
    status: 'upcoming',
    showtimes: ['11:00 AM', '2:15 PM', '5:30 PM', '8:45 PM', '10:30 PM'],
  },
  {
    id: 'evt-comedy-1',
    name: 'Laugh Riot Live',
    category: 'comedy',
    venue: 'Comedy Cellar Hall',
    city: 'Pune',
    dateLabel: 'Sat, 20 Dec · 8:00 PM',
    subLabel: 'with Rohan Joshi and Anubhav Singh',
    price: 899,
    language: 'Hindi',
    timeSlot: 'evening',
    seatsLeft: 250,
    capacity: 250,
    status: 'upcoming',
    featured: true,
  },
  {
    id: 'evt-concert-1',
    name: 'Indie Summer Fest',
    category: 'concert',
    venue: 'Open Air Ground',
    city: 'Pune',
    dateLabel: 'Sun, 21 Dec · 5:00 PM',
    subLabel: 'Selling fast',
    price: 1500,
    language: 'English',
    timeSlot: 'evening',
    seatsLeft: 18,
    capacity: 500,
    status: 'selling_fast',
  },
  {
    id: 'evt-theatre-1',
    name: 'Hamlet Reimagined',
    category: 'theatre',
    venue: 'Kala Mandir',
    city: 'Kolkata',
    dateLabel: 'Mon, 22 Dec · 6:30 PM',
    subLabel: '',
    price: 650,
    language: 'English',
    timeSlot: 'evening',
    seatsLeft: 120,
    capacity: 300,
    status: 'upcoming',
  },
  {
    id: 'evt-conf-1',
    name: 'Tech Summit',
    category: 'conference',
    venue: 'Expo Centre',
    city: 'Mumbai',
    dateLabel: 'Sat, 20 Dec · 9:00 AM',
    subLabel: '',
    price: 800,
    language: 'English',
    timeSlot: 'morning',
    seatsLeft: 0,
    capacity: 500,
    status: 'sold_out',
  },
  {
    id: 'evt-sports-1',
    name: 'Cup Final',
    category: 'sports',
    venue: 'City Stadium',
    city: 'Delhi',
    dateLabel: 'Today · 4:00 PM',
    subLabel: '',
    price: 500,
    language: 'Hindi',
    timeSlot: 'afternoon',
    seatsLeft: 40,
    capacity: 900,
    status: 'started',
  },
  {
    id: 'evt-comedy-2',
    name: 'Rohan Joshi: Live',
    category: 'comedy',
    venue: 'Studio 9',
    city: 'Pune',
    dateLabel: 'Fri, 26 Dec · 7:30 PM',
    subLabel: '',
    price: 749,
    language: 'Hindi',
    timeSlot: 'evening',
    seatsLeft: 180,
    capacity: 220,
    status: 'upcoming',
  },
  {
    id: 'evt-movie-2',
    name: 'Paper Moons',
    category: 'movie',
    venue: 'Cinépolis',
    city: 'Pune',
    dateLabel: 'Today · 4 shows',
    subLabel: 'Shows from 1:30 PM',
    price: 180,
    language: 'Marathi',
    timeSlot: 'afternoon',
    seatsLeft: 64,
    capacity: 120,
    status: 'upcoming',
    showtimes: ['1:30 PM', '4:15 PM', '7:00 PM', '9:45 PM'],
  },
];

const SEED_BOOKINGS = [
  {
    id: 'bk-1',
    reference: 'EVT-8F3K2A',
    eventId: 'evt-comedy-1',
    eventName: 'Laugh Riot Live',
    category: 'comedy',
    venue: 'Comedy Cellar Hall · Pune',
    dateLabel: 'Sat, 20 Dec · 8:00 PM',
    quantity: 2,
    seats: [],
    total: 1798,
    status: 'upcoming',
  },
  {
    id: 'bk-2',
    reference: 'EVT-4M9PXQ',
    eventId: 'evt-movie-1',
    eventName: 'Neon Harbor',
    category: 'movie',
    venue: 'PVR Phoenix · Pune',
    dateLabel: 'Today · 5:30 PM',
    quantity: 2,
    seats: ['D5', 'D6'],
    total: 440,
    status: 'upcoming',
  },
  {
    id: 'bk-3',
    reference: 'EVT-1K7ZNB',
    eventId: 'evt-theatre-1',
    eventName: 'Hamlet Reimagined',
    category: 'theatre',
    venue: 'Kala Mandir · Kolkata',
    dateLabel: 'Mon, 22 Dec · 6:30 PM',
    quantity: 1,
    seats: [],
    total: 650,
    status: 'cancelled',
  },
];

const SEED_PROFILE = {
  name: 'Asha Kapoor',
  email: 'asha.kapoor@example.com',
  phone: '+91 98201 44510',
  city: 'Pune',
  initials: 'AK',
};

let store = null;

function getStore() {
  if (!store) resetUserStore();
  return store;
}

export function resetUserStore() {
  store = {
    events: SEED_EVENTS.map((e) => ({ ...e })),
    bookings: SEED_BOOKINGS.map((b) => ({ ...b, seats: [...b.seats] })),
    profile: { ...SEED_PROFILE },
  };
}

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';
const IS_LIVE = import.meta.env.VITE_API_MODE === 'live';

async function liveRequest(path, options = {}) {
  const token = typeof localStorage !== 'undefined' ? localStorage.getItem('access_token') : '';
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.message || `Request failed (${res.status})`);
  }
  return res.status === 204 ? null : res.json();
}

function mapBackendEvent(e) {
  return {
    id: String(e.id),
    name: e.name,
    category: e.category,
    venue: e.venue,
    city: e.city || 'Pune',
    dateLabel: e.starts_at ? new Date(e.starts_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : '',
    subLabel: e.description || '',
    price: Number(e.ticket_price || 0),
    seatsLeft: Number(e.seats_available ?? 0),
    capacity: Number(e.seats_available ?? 0),
    status: e.is_sold_out ? 'sold_out' : e.has_started ? 'started' : 'upcoming',
    imageUrl: e.image_url || '',
  };
}

export const userApi = {
  events: {
    async list({
      search = '',
      category = '',
      city = '',
      venue = '',
      dateFilter = '',
      timeOfDay = '',
      language = '',
      sellingFastOnly = false,
      minPrice = null,
      maxPrice = null,
      hideSoldOut = false,
      sort = 'soonest',
    } = {}) {
      if (IS_LIVE) {
        const params = new URLSearchParams();
        if (search.trim()) params.set('search', search.trim());
        if (category) params.set('category', category);
        const data = await liveRequest(`/api/events/?${params.toString()}`);
        const items = Array.isArray(data) ? data : data?.results || [];
        return items.map(mapBackendEvent);
      }
      const q = search.trim().toLowerCase();
      let rows = getStore().events.filter((e) => {
        if (category && e.category !== category) return false;
        if (city && city !== 'All cities' && e.city !== city) return false;
        if (venue && e.venue !== venue) return false;
        if (timeOfDay && e.timeSlot !== timeOfDay) return false;
        if (language && e.language !== language) return false;
        if (sellingFastOnly && e.status !== 'selling_fast') return false;
        if (dateFilter === 'today' && !e.dateLabel.startsWith('Today')) return false;
        if (
          dateFilter === 'weekend' &&
          !e.dateLabel.includes('Sat') &&
          !e.dateLabel.includes('Sun')
        )
          return false;
        if (minPrice !== null && e.price < minPrice) return false;
        if (maxPrice !== null && e.price > maxPrice) return false;
        if (hideSoldOut && (e.seatsLeft === 0 || e.status === 'sold_out')) return false;
        if (q && !`${e.name} ${e.venue} ${e.city}`.toLowerCase().includes(q)) return false;
        return true;
      });
      if (sort === 'price_asc') rows = [...rows].sort((a, b) => a.price - b.price);
      if (sort === 'price_desc') rows = [...rows].sort((a, b) => b.price - a.price);
      return rows;
    },
    async get(id) {
      if (IS_LIVE) return mapBackendEvent(await liveRequest(`/api/events/${id}/`));
      const ev = getStore().events.find((e) => e.id === id);
      if (!ev) throw new Error('Event not found');
      return { ...ev };
    },
  },
  bookings: {
    async list({ status = '' } = {}) {
      if (IS_LIVE) {
        const data = await liveRequest('/api/bookings/me/');
        const items = Array.isArray(data) ? data : data?.results || [];
        return items.map((b) => ({
          id: String(b.id),
          reference: b.reference || `EVT-${b.id}`,
          eventId: String(b.event?.id || b.event_id),
          eventName: b.event?.name || 'Event',
          category: b.event?.category || 'concert',
          venue: b.event?.venue || '',
          dateLabel: b.event?.starts_at ? new Date(b.event.starts_at).toLocaleString('en-IN') : '',
          quantity: b.quantity,
          seats: [],
          total: Number(b.total_price || 0),
          status: b.status === 'cancelled' ? 'cancelled' : 'upcoming',
        }));
      }
      const rows = getStore().bookings;
      return status ? rows.filter((b) => b.status === status) : [...rows];
    },
    async create({ eventId, quantity, seats = [], showtime = '' }) {
      if (IS_LIVE) {
        return liveRequest(`/api/events/${eventId}/book/`, {
          method: 'POST',
          body: JSON.stringify({ quantity: seats.length || quantity }),
        });
      }
      const s = getStore();
      const ev = s.events.find((e) => e.id === eventId);
      if (!ev) throw new Error('Event not found');
      const qty = seats.length || quantity;
      if (qty < 1 || qty > ev.seatsLeft) throw new Error('Not enough seats available');
      ev.seatsLeft -= qty;
      if (ev.seatsLeft === 0) ev.status = 'sold_out';
      const booking = {
        id: `bk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        reference: `EVT-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
        eventId: ev.id,
        eventName: ev.name,
        category: ev.category,
        venue: `${ev.venue} · ${ev.city}`,
        dateLabel: showtime ? `Today · ${showtime}` : ev.dateLabel,
        quantity: qty,
        seats: [...seats],
        total: ev.price * qty,
        status: 'upcoming',
      };
      s.bookings.unshift(booking);
      return booking;
    },
    async cancel(id) {
      if (IS_LIVE) {
        return liveRequest(`/api/bookings/${id}/cancel/`, { method: 'POST' });
      }
      const s = getStore();
      const bk = s.bookings.find((b) => b.id === id);
      if (!bk || bk.status !== 'upcoming') throw new Error('Cannot cancel booking');
      bk.status = 'cancelled';
      const ev = s.events.find((e) => e.id === bk.eventId);
      if (ev) {
        ev.seatsLeft += bk.quantity;
        if (ev.status === 'sold_out' && ev.seatsLeft > 0) ev.status = 'upcoming';
      }
      return { ...bk };
    },
  },
  profile: {
    async get() {
      return { ...getStore().profile };
    },
    async update(patch) {
      const s = getStore();
      s.profile = { ...s.profile, ...patch };
      return { ...s.profile };
    },
  },
};
