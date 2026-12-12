import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { DonutGauge } from './DonutGauge.jsx';

describe('DonutGauge', () => {
  test('renders accessible ring gauge with dasharray for percentage', () => {
    const { container } = render(<DonutGauge value={70} label="70% checked in" />);
    expect(screen.getByRole('img', { name: '70% checked in' })).toBeInTheDocument();
    const circles = container.querySelectorAll('circle');
    expect(circles).toHaveLength(2);
    expect(circles[1].getAttribute('stroke-dasharray')).toBeTruthy();
  });
});
