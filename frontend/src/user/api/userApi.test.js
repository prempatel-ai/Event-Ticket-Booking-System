import { beforeEach, describe, expect, test } from 'vitest';
import { resetUserStore, userApi } from './userApi.js';

describe('userApi', () => {
  beforeEach(() => {
    resetUserStore();
  });

  test('lists events with category, city, maxPrice, hideSoldOut, and search filters', async () => {
    const all = await userApi.events.list({});
    expect(all.length).toBeGreaterThanOrEqual(8);

    const comedy = await userApi.events.list({ category: 'comedy' });
    expect(comedy.every((e) => e.category === 'comedy')).toBe(true);

    const cheap = await userApi.events.list({ maxPrice: 700 });
    expect(cheap.every((e) => e.price <= 700)).toBe(true);

    const available = await userApi.events.list({ hideSoldOut: true });
    expect(available.every((e) => e.seatsLeft > 0)).toBe(true);

    const search = await userApi.events.list({ search: 'Neon Harbor' });
    expect(search).toHaveLength(1);
    expect(search[0].category).toBe('movie');
  });

  test('creates and cancels a booking and updates event seatsLeft', async () => {
    const [first] = await userApi.events.list({ search: 'Laugh Riot Live' });
    const initialLeft = first.seatsLeft;

    const created = await userApi.bookings.create({ eventId: first.id, quantity: 2 });
    expect(created.quantity).toBe(2);
    expect(created.total).toBe(first.price * 2);
    expect(created.status).toBe('upcoming');

    const afterBook = await userApi.events.get(first.id);
    expect(afterBook.seatsLeft).toBe(initialLeft - 2);

    await userApi.bookings.cancel(created.id);
    const list = await userApi.bookings.list({ status: 'cancelled' });
    expect(list.some((b) => b.id === created.id)).toBe(true);

    const afterCancel = await userApi.events.get(first.id);
    expect(afterCancel.seatsLeft).toBe(initialLeft);
  });

  test('reads and updates user profile', async () => {
    const profile = await userApi.profile.get();
    expect(profile.name).toBe('Asha Kapoor');

    const updated = await userApi.profile.update({ name: 'Asha K.', city: 'Mumbai' });
    expect(updated.name).toBe('Asha K.');
    expect(updated.city).toBe('Mumbai');
  });
});
