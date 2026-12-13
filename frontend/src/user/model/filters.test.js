import { describe, expect, it } from 'vitest';
import { applyClientView, buildSearchParams, DEFAULT_FILTERS, hasServerFilters } from './filters.js';

describe('user event filters', () => {
  it('builds search params for city, q, category, datePreset, and pricePreset', () => {
    const now = new Date('2027-01-15T12:00:00Z');
    const params = buildSearchParams(
      { ...DEFAULT_FILTERS, category: 'concert', city: 'Mumbai', q: 'jazz', datePreset: 'today', pricePreset: 'under500' },
      now
    );
    expect(params.get('category')).toBe('concert');
    expect(params.get('city')).toBe('Mumbai');
    expect(params.get('q')).toBe('jazz');
    expect(params.get('date_from')).toBe('2027-01-15');
    expect(params.get('date_to')).toBe('2027-01-15');
    expect(params.get('max_price')).toBe('500');
    expect(hasServerFilters({ ...DEFAULT_FILTERS, q: 'jazz' })).toBe(true);
    expect(hasServerFilters(DEFAULT_FILTERS)).toBe(false);
  });

  it('applies availableOnly filter and price sorting', () => {
    const events = [
      { id: 1, price: 900, startsAt: '2027-02-02T18:00:00Z', hasStarted: false, isSoldOut: false, seatsAvailable: 5 },
      { id: 2, price: 300, startsAt: '2027-02-01T18:00:00Z', hasStarted: false, isSoldOut: true, seatsAvailable: 0 },
      { id: 3, price: 450, startsAt: '2027-02-03T18:00:00Z', hasStarted: false, isSoldOut: false, seatsAvailable: 8 },
    ];
    const out = applyClientView(events, { ...DEFAULT_FILTERS, availableOnly: true, sort: 'price_asc' });
    expect(out.map((e) => e.id)).toEqual([3, 1]);
  });
});
