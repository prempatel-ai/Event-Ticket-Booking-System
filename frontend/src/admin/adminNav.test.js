import { describe, expect, test } from 'vitest';
import { ADMIN_NAV } from './adminNav.js';

describe('ADMIN_NAV', () => {
  test('has five entries with unique paths', () => {
    expect(ADMIN_NAV).toHaveLength(5);
    const paths = ADMIN_NAV.map((item) => item.path);
    expect(new Set(paths).size).toBe(5);
    expect(paths).toEqual(['/admin', '/admin/events', '/admin/bookings', '/admin/check-in', '/admin/activity']);
  });
});
