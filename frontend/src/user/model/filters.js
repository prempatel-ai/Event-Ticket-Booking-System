export const DEFAULT_FILTERS = {
  category: 'all',
  city: '',
  q: '',
  datePreset: 'any',
  dateFrom: '',
  dateTo: '',
  pricePreset: 'any',
  minPrice: '',
  maxPrice: '',
  availableOnly: false,
  sort: 'soonest',
};

function toIsoDate(d) {
  return d.toISOString().slice(0, 10);
}

function addDays(base, days) {
  const copy = new Date(base.getTime());
  copy.setUTCDate(copy.getUTCDate() + days);
  return copy;
}

function resolveDateBounds(filters, now) {
  const ref = now instanceof Date ? now : new Date(now);
  if (filters.datePreset === 'today') {
    const day = toIsoDate(ref);
    return { date_from: day, date_to: day };
  }
  if (filters.datePreset === 'weekend') {
    const dow = ref.getUTCDay();
    const toSat = (6 - dow + 7) % 7;
    const sat = addDays(ref, toSat);
    return { date_from: toIsoDate(sat), date_to: toIsoDate(addDays(sat, 1)) };
  }
  if (filters.datePreset === 'month') {
    const end = new Date(Date.UTC(ref.getUTCFullYear(), ref.getUTCMonth() + 1, 0));
    return { date_from: toIsoDate(ref), date_to: toIsoDate(end) };
  }
  if (filters.datePreset === 'custom') {
    return {
      ...(filters.dateFrom ? { date_from: filters.dateFrom } : {}),
      ...(filters.dateTo ? { date_to: filters.dateTo } : {}),
    };
  }
  return {};
}

function resolvePriceBounds(filters) {
  const { pricePreset, minPrice, maxPrice } = filters;
  if (pricePreset === 'custom') {
    return {
      ...(minPrice !== '' ? { min_price: String(minPrice) } : {}),
      ...(maxPrice !== '' ? { max_price: String(maxPrice) } : {}),
    };
  }
  if (pricePreset === 'free') return { max_price: '0' };
  if (pricePreset === 'under500') return { max_price: '500' };
  if (pricePreset === '500to1500') return { min_price: '500', max_price: '1500' };
  if (pricePreset === '1500plus') return { min_price: '1500' };
  return {};
}

/** Build URLSearchParams for GET /api/events/search from active filter state. */
export function buildSearchParams(filters, now = new Date()) {
  const params = new URLSearchParams();
  if (filters.category && filters.category !== 'all') params.set('category', filters.category);
  if (filters.city?.trim()) params.set('city', filters.city.trim());
  if (filters.q?.trim()) params.set('q', filters.q.trim());
  const dates = resolveDateBounds(filters, now);
  Object.entries(dates).forEach(([k, v]) => params.set(k, v));
  const prices = resolvePriceBounds(filters);
  Object.entries(prices).forEach(([k, v]) => params.set(k, v));
  return params;
}

/** Return true when any server-side filter is active. */
export function hasServerFilters(filters) {
  return Boolean(
    (filters.category && filters.category !== 'all') ||
      filters.city?.trim() ||
      filters.q?.trim() ||
      (filters.datePreset && filters.datePreset !== 'any') ||
      (filters.pricePreset && filters.pricePreset !== 'any')
  );
}

/** Apply client-side availability filter and sort order after fetching events. */
export function applyClientView(events, filters) {
  const filtered = filters.availableOnly
    ? events.filter((ev) => !ev.hasStarted && !ev.isSoldOut && ev.seatsAvailable > 0)
    : [...events];
  if (filters.sort === 'price_asc') return filtered.sort((a, b) => a.price - b.price);
  if (filters.sort === 'price_desc') return filtered.sort((a, b) => b.price - a.price);
  return filtered.sort((a, b) => new Date(a.startsAt) - new Date(b.startsAt));
}
