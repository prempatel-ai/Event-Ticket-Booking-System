import { describe, expect, test } from 'vitest';
import { PAST_AFTER_HOURS, deriveStatus, isLowSeats } from './status.js';

describe('deriveStatus and isLowSeats', () => {
  const now = new Date('2026-12-12T17:00:00Z');

  test('exports PAST_AFTER_HOURS = 24', () => {
    expect(PAST_AFTER_HOURS).toBe(24);
  });

  test('draft takes precedence over everything', () => {
    expect(
      deriveStatus({ startsAt: '2026-12-10T10:00:00Z', seatsLeft: 0, isDraft: true }, now)
    ).toBe('draft');
  });

  test('past when startsAt + 24h <= now', () => {
    expect(
      deriveStatus({ startsAt: '2026-12-11T17:00:00Z', seatsLeft: 100, isDraft: false }, now)
    ).toBe('past');
    expect(
      deriveStatus({ startsAt: '2026-12-11T17:00:01Z', seatsLeft: 100, isDraft: false }, now)
    ).toBe('started');
  });

  test('started when startsAt <= now and within 24h', () => {
    expect(
      deriveStatus({ startsAt: '2026-12-12T17:00:00Z', seatsLeft: 0, isDraft: false }, now)
    ).toBe('started');
  });

  test('sold_out when upcoming and seatsLeft === 0', () => {
    expect(
      deriveStatus({ startsAt: '2026-12-20T09:00:00Z', seatsLeft: 0, isDraft: false }, now)
    ).toBe('sold_out');
  });

  test('upcoming when future and seatsLeft > 0', () => {
    expect(
      deriveStatus({ startsAt: '2026-12-12T19:00:00Z', seatsLeft: 358, isDraft: false }, now)
    ).toBe('upcoming');
  });

  test('isLowSeats checks < 10% remaining and not past', () => {
    expect(isLowSeats({ seatsLeft: 99, capacity: 1000, status: 'upcoming' })).toBe(true);
    expect(isLowSeats({ seatsLeft: 100, capacity: 1000, status: 'upcoming' })).toBe(false);
    expect(isLowSeats({ seatsLeft: 0, capacity: 1000, status: 'sold_out' })).toBe(false);
    expect(isLowSeats({ seatsLeft: 10, capacity: 1000, status: 'past' })).toBe(false);
  });
});
