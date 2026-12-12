import { describe, expect, test } from 'vitest';
import { formatCount, formatEventDate, formatPrice, formatRange, initials } from './format.js';

describe('format helpers', () => {
  test('formatPrice formats INR without decimals', () => {
    expect(formatPrice(1200)).toBe('₹1,200');
    expect(formatPrice(0)).toBe('₹0');
    expect(formatPrice(500)).toBe('₹500');
  });

  test('formatCount formats numbers with commas', () => {
    expect(formatCount(1840)).toBe('1,840');
    expect(formatCount(12)).toBe('12');
  });

  test('formatEventDate returns Today only when same day and already started', () => {
    const now = new Date('2026-12-12T17:00:00Z');
    expect(formatEventDate('2026-12-12T16:00:00Z', now)).toEqual({
      day: 'Today',
      time: '4:00 PM',
    });
    expect(formatEventDate('2026-12-12T19:00:00Z', now)).toEqual({
      day: '12 Dec',
      time: '7:00 PM',
    });
    expect(formatEventDate('2026-12-20T09:00:00Z', now)).toEqual({
      day: '20 Dec',
      time: '9:00 AM',
    });
  });

  test('initials returns first letters of first two words', () => {
    expect(initials('Rock Night')).toBe('RN');
    expect(initials('Laugh Riot Live')).toBe('LR');
    expect(initials('Hamlet')).toBe('HA');
  });

  test('formatRange uses en dash', () => {
    expect(formatRange(1, 5, 12)).toBe('Showing 1–5 of 12 events');
  });
});
