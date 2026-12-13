import { beforeEach, describe, expect, it, vi } from 'vitest';
import { writeSession } from '../../auth/sessionStorage.js';
import { installFetchStub } from '../../test/fetchStub.js';
import { DEFAULT_FILTERS } from '../model/filters.js';
import { bookEvent, cancelBooking, getEventDetail, listMyBookings, searchEvents } from './userApi.js';

describe('userApi', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('calls public event endpoints with auth: none even when session exists', async () => {
    writeSession({
      access: 'tok',
      refresh: 'ref',
      user: { id: 1, name: 'Asha', email: 'a@x.com', is_staff: false },
    });
    const spy = installFetchStub((url) => {
      if (url.startsWith('/api/events/search')) {
        return {
          body: [
            {
              id: 7,
              code: 'LR-1',
              name: 'Laugh Riot',
              description: '',
              venue: 'Cellar',
              street_address: '',
              city: 'Pune',
              state: 'Maharashtra',
              category: 'comedy',
              starts_at: '2027-03-01T18:30:00Z',
              ticket_price: '899.00',
              seats_available: 10,
              has_started: false,
              is_sold_out: false,
            },
          ],
        };
      }
      return {
        body: {
          id: 7,
          code: 'LR-1',
          name: 'Laugh Riot',
          description: 'Stand-up',
          venue: 'Cellar',
          street_address: '12 MG Road',
          city: 'Pune',
          state: 'Maharashtra',
          category: 'comedy',
          starts_at: '2027-03-01T18:30:00Z',
          ticket_price: '899.00',
          seats_available: 10,
          has_started: false,
          is_sold_out: false,
          lineup: [{ id: 1, name: 'Rohan', role: 'headliner', short_description: 'Main act', sort_order: 0 }],
        },
      };
    });

    const list = await searchEvents({ ...DEFAULT_FILTERS, city: 'Pune', q: 'laugh' });
    expect(list[0].city).toBe('Pune');
    expect(spy.mock.calls[0][0]).toContain('city=Pune');
    expect(spy.mock.calls[0][1].headers.Authorization).toBeUndefined();

    const detail = await getEventDetail(7);
    expect(detail.lineup[0].roleLabel).toBe('Headliner');
    expect(spy.mock.calls[1][1].headers.Authorization).toBeUndefined();
  });

  it('sends Bearer token on bookEvent, listMyBookings, and cancelBooking', async () => {
    writeSession({
      access: 'tok-user',
      refresh: 'ref',
      user: { id: 1, name: 'Asha', email: 'a@x.com', is_staff: false },
    });
    const bookingPayload = {
      id: 31,
      reference: 'EVT-8F3K2A',
      event: { id: 7, code: 'LR-1', name: 'Laugh Riot', venue: 'Cellar', starts_at: '2027-03-01T18:30:00Z' },
      tickets: 2,
      unit_price: '899.00',
      total_price: '1798.00',
      status: 'confirmed',
      booked_at: '2026-12-11T10:15:00Z',
      cancelled_at: null,
      can_cancel: true,
    };
    const spy = installFetchStub((url) => {
      if (url === '/api/bookings/me') return { body: [bookingPayload] };
      if (url === '/api/bookings/31/cancel') {
        return { body: { ...bookingPayload, status: 'cancelled', can_cancel: false } };
      }
      return { status: 201, body: bookingPayload };
    });

    const created = await bookEvent(7, 2);
    expect(created.reference).toBe('EVT-8F3K2A');
    expect(spy.mock.calls[0][1].headers.Authorization).toBe('Bearer tok-user');

    const mine = await listMyBookings();
    expect(mine).toHaveLength(1);
    expect(mine[0].totalPrice).toBe(1798);

    const cancelled = await cancelBooking(31);
    expect(cancelled.status).toBe('cancelled');
    expect(cancelled.canCancel).toBe(false);
  });
});
