import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { ProgressBar } from './ProgressBar.jsx';

describe('ProgressBar', () => {
  test('clamps value between 0 and max', () => {
    const { rerender } = render(<ProgressBar value={-10} max={200} label="Seats sold" />);
    let bar = screen.getByRole('progressbar', { name: 'Seats sold' });
    expect(bar).toHaveAttribute('aria-valuenow', '0');
    expect(bar.firstChild).toHaveStyle({ width: '0%' });

    rerender(<ProgressBar value={250} max={200} label="Seats sold" />);
    bar = screen.getByRole('progressbar', { name: 'Seats sold' });
    expect(bar).toHaveAttribute('aria-valuenow', '200');
    expect(bar.firstChild).toHaveStyle({ width: '100%' });
  });

  test('exposes aria values, accessible name, and width', () => {
    render(<ProgressBar value={70} max={100} width={110} label="Gate check-in" />);
    const bar = screen.getByRole('progressbar', { name: 'Gate check-in' });
    expect(bar).toHaveAttribute('aria-valuemin', '0');
    expect(bar).toHaveAttribute('aria-valuemax', '100');
    expect(bar).toHaveAttribute('aria-valuenow', '70');
    expect(bar).toHaveStyle({ width: '110px' });
    expect(bar.firstChild).toHaveStyle({ width: '70%' });
  });
});
