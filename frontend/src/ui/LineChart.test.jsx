import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { LineChart } from './LineChart.jsx';

describe('LineChart', () => {
  test('renders desktop and compact paths from values with accessible label', () => {
    const { container, rerender } = render(
      <LineChart
        label="Bookings rose from 40 on Monday to 110 on Sunday"
        values={[10, 30, 20, 60, 70, 100, 120]}
      />
    );
    expect(
      screen.getByRole('img', { name: 'Bookings rose from 40 on Monday to 110 on Sunday' })
    ).toBeInTheDocument();
    const paths = container.querySelectorAll('path');
    expect(paths[2].getAttribute('d')).toBe(
      'M40 150L120 130L200 140L280 100L360 90L440 60L520 40'
    );

    rerender(
      <LineChart
        variant="compact"
        label="Daily bookings rose through the week"
        values={[10, 30, 20, 60, 70, 100, 120]}
        yOverride={[70, 60, 64, 40, 34, 18, 10]}
      />
    );
    const compactPaths = container.querySelectorAll('path');
    expect(compactPaths[1].getAttribute('d')).toBe(
      'M0 70L50 60L100 64L150 40L200 34L250 18L300 10'
    );
  });
});
