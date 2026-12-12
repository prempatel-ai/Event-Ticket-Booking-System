import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { ClockProvider, resolveNowFromSearch, useNow } from './clock.js';

function NowProbe() {
  const now = useNow();
  return <span data-testid="now">{now.toISOString()}</span>;
}

describe('clock', () => {
  test('returns injected now from ClockProvider', () => {
    const fixed = new Date('2026-12-12T17:00:00.000Z');
    render(
      <ClockProvider now={fixed}>
        <NowProbe />
      </ClockProvider>
    );
    expect(screen.getByTestId('now').textContent).toBe('2026-12-12T17:00:00.000Z');
  });

  test('defaults to real time when no ClockProvider is mounted', () => {
    const before = Date.now();
    render(<NowProbe />);
    const after = Date.now();
    const got = new Date(screen.getByTestId('now').textContent).getTime();
    expect(got).toBeGreaterThanOrEqual(before - 50);
    expect(got).toBeLessThanOrEqual(after + 50);
  });

  test('ignores now query parameter in production mode', () => {
    const devNow = resolveNowFromSearch('?parity=1&now=2026-12-12T17:00:00Z', 'development');
    expect(devNow?.toISOString()).toBe('2026-12-12T17:00:00.000Z');

    const prodNow = resolveNowFromSearch('?parity=1&now=2026-12-12T17:00:00Z', 'production');
    expect(prodNow).toBeNull();
  });
});
