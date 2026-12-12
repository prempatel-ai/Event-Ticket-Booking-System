import { describe, expect, test } from 'vitest';
import { ADMIN_NAV } from './adminNav.js';

describe('ADMIN_NAV', () => {
  test('has four entries with unique paths', () => {
    expect(ADMIN_NAV).toHaveLength(4);
    const paths = ADMIN_NAV.map((item) => item.path);
    expect(new Set(paths).size).toBe(4);
    expect(paths).toEqual(['/admin', '/admin/events', '/admin/bookings', '/admin/check-in']);
  });
});
