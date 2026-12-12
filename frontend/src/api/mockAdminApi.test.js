import { describe, expect, test } from 'vitest';
import { ApiError } from './ApiError.js';
import { createMockAdminApi } from './mockAdminApi.js';

const NOW = new Date('2026-12-12T17:00:00Z');

describe('mockAdminApi', () => {
  const makeApi = () => createMockAdminApi(() => NOW);

  test('list returns the 12 sample events sorted by date soonest by default', async () => {
    const api = makeApi();
    const events = await api.events.list();
    expect(events).toHaveLength(12);
    expect(events[0].name).toBe('Rock Night');
    expect(events[1].name).toBe('Cup Final');
  });

  test('counts match the design chips (12, 7, 2, 1, 2) and ignore status filter', async () => {
    const api = makeApi();
    const counts = await api.events.counts({ status: 'sold_out' });
    expect(counts).toEqual({
      all: 12,
      upcoming: 7,
      sold_out: 2,
      started: 1,
      past: 2,
    });
  });

  test('search matches name, venue, city, and code case-insensitively', async () => {
    const api = makeApi();
    expect((await api.events.list({ search: 'rn-4k7q' })).map((e) => e.code)).toEqual(['RN-4K7Q']);
    expect((await api.events.list({ search: 'KALA MANDIR' })).map((e) => e.name)).toEqual([
      'Hamlet Reimagined',
    ]);
    expect((await api.events.list({ search: 'delhi' })).some((e) => e.name === 'Cup Final')).toBe(
      true
    );
  });

  test('category filter, status filter, and sort options work', async () => {
    const api = makeApi();
    const comedy = await api.events.list({ category: 'comedy' });
    expect(comedy.every((e) => e.category === 'comedy')).toBe(true);

    const soldOut = await api.events.list({ status: 'sold_out' });
    expect(soldOut).toHaveLength(2);

    const byName = await api.events.list({ sort: 'name_asc' });
    const names = byName.map((e) => e.name);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));

    const bySeats = await api.events.list({ sort: 'seats_asc' });
    expect(bySeats[0].seatsLeft).toBe(0);

    const byPrice = await api.events.list({ sort: 'price_desc' });
    expect(byPrice[0].price).toBeGreaterThanOrEqual(byPrice[byPrice.length - 1].price);

    const byDateDesc = await api.events.list({ sort: 'date_desc' });
    expect(new Date(byDateDesc[0].startsAt).getTime()).toBeGreaterThanOrEqual(
      new Date(byDateDesc[byDateDesc.length - 1].startsAt).getTime()
    );
  });

  test('counts respect search and category filters', async () => {
    const api = makeApi();
    const counts = await api.events.counts({ category: 'comedy' });
    expect(counts.all).toBe(3);
  });

  test('update replaces editable fields, keeps seats and code, and passes through omitted description/address', async () => {
    const api = makeApi();
    const before = await api.events.get('rock-night');
    const updated = await api.events.update('rock-night', {
      name: 'Rock Night Live',
      venue: 'Main Arena',
      city: 'Pune',
      state: 'Maharashtra',
      category: 'concert',
      startsAt: before.startsAt,
      price: 1500,
    });
    expect(updated.name).toBe('Rock Night Live');
    expect(updated.code).toBe('RN-4K7Q');
    expect(updated.seatsLeft).toBe(before.seatsLeft);
    expect(updated.description).toBe(before.description);
    expect(updated.streetAddress).toBe(before.streetAddress);
  });

  test('update validation errors have field keys', async () => {
    const api = makeApi();
    await expect(
      api.events.update('rock-night', {
        name: '',
        venue: '',
        city: 'Pune',
        state: 'Maharashtra',
        category: 'invalid',
        startsAt: 'not-a-date',
        price: -10,
      })
    ).rejects.toMatchObject({
      status: 400,
      code: 'validation_error',
      fields: {
        name: expect.any(Array),
        venue: expect.any(Array),
        category: expect.any(Array),
        startsAt: expect.any(Array),
        ticket_price: expect.any(Array),
      },
    });
  });

  test('addSeats and removeSeats update seats and recompute status', async () => {
    const api = makeApi();
    const added = await api.events.addSeats('tech-summit', 50);
    expect(added.seatsLeft).toBe(50);
    expect(added.status).toBe('upcoming');

    const undone = await api.events.removeSeats('tech-summit', 50);
    expect(undone.seatsLeft).toBe(0);
    expect(undone.status).toBe('sold_out');

    await expect(api.events.removeSeats('tech-summit', 1)).rejects.toMatchObject({
      status: 409,
      code: 'not_enough_seats',
    });
  });

  test('remove succeeds when bookingsTotal === 0 and fails with event_has_bookings otherwise', async () => {
    const api = makeApi();
    await expect(api.events.remove('rock-night')).rejects.toMatchObject({
      status: 409,
      code: 'event_has_bookings',
    });

    await api.events.remove('laugh-riot-live');
    await expect(api.events.get('laugh-riot-live')).rejects.toBeInstanceOf(ApiError);
  });

  test('unknown id fails with not_found', async () => {
    const api = makeApi();
    await expect(api.events.get('does-not-exist')).rejects.toMatchObject({
      status: 404,
      code: 'not_found',
    });
  });

  test('exportCsv builds escaped CSV for filtered events', async () => {
    const api = makeApi();
    const csv = await api.events.exportCsv({ search: 'Rock Night' });
    const lines = csv.trim().split('\n');
    expect(lines[0]).toBe(
      'Code,Name,Category,Venue,City,State,Starts at,Price,Seats left,Capacity,Status'
    );
    expect(lines).toHaveLength(2);
    expect(lines[1]).toContain('RN-4K7Q,Rock Night,concert,Arena Hall,Pune,Maharashtra');
  });

  test('overview returns verbatim design numbers and store is isolated per instance', async () => {
    const api1 = makeApi();
    const api2 = makeApi();
    const ov = await api1.overview();
    expect(ov.stats).toHaveLength(4);
    expect(ov.stats[0].value).toBe('12');
    expect(ov.stats[1].value).toBe('1,840');

    await api1.events.addSeats('tech-summit', 50);
    const ts2 = await api2.events.get('tech-summit');
    expect(ts2.seatsLeft).toBe(0);
  });
});
