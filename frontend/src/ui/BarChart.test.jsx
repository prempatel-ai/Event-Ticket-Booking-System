import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { BarChart } from './BarChart.jsx';

describe('BarChart', () => {
  test('renders bars with accessible label and shows hover readout', () => {
    const data = [
      { label: 'Mon', value: 40 },
      { label: 'Tue', value: 80 },
    ];
    const { container } = render(<BarChart data={data} label="Bookings per day" />);
    expect(screen.getByRole('img', { name: 'Bookings per day' })).toBeInTheDocument();
    const rects = container.querySelectorAll('rect');
    expect(rects).toHaveLength(2);
    fireEvent.mouseEnter(rects[1]);
    expect(screen.getByRole('status')).toHaveTextContent('Tickets: 80');
  });
});
