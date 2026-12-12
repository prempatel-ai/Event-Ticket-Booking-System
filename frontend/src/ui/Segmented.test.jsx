import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';
import { Segmented } from './Segmented.jsx';

const OPTIONS = [
  { value: 'all', label: 'All 128' },
  { value: 'confirmed', label: 'Confirmed 112' },
  { value: 'cancelled', label: 'Cancelled 16' },
];

describe('Segmented', () => {
  test('renders radiogroup with checked item and only checked item tabbable', () => {
    render(
      <Segmented options={OPTIONS} value="confirmed" onChange={() => {}} label="Filter bookings" />
    );
    expect(screen.getByRole('radiogroup', { name: 'Filter bookings' })).toBeInTheDocument();
    const radios = screen.getAllByRole('radio');
    expect(radios).toHaveLength(3);
    expect(radios[0]).toHaveAttribute('aria-checked', 'false');
    expect(radios[0]).toHaveAttribute('tabindex', '-1');
    expect(radios[1]).toHaveAttribute('aria-checked', 'true');
    expect(radios[1]).toHaveAttribute('tabindex', '0');
    expect(radios[2]).toHaveAttribute('aria-checked', 'false');
    expect(radios[2]).toHaveAttribute('tabindex', '-1');
  });

  test('click changes value', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Segmented options={OPTIONS} value="all" onChange={onChange} label="Filter" />);
    await user.click(screen.getByRole('radio', { name: 'Cancelled 16' }));
    expect(onChange).toHaveBeenCalledWith('cancelled');
  });

  test('arrow keys move selection and wrap, and Home/End jump to bounds', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const { rerender } = render(
      <Segmented options={OPTIONS} value="all" onChange={onChange} label="Filter" />
    );
    const radios = screen.getAllByRole('radio');
    radios[0].focus();
    await user.keyboard('{ArrowLeft}');
    expect(onChange).toHaveBeenCalledWith('cancelled');

    onChange.mockClear();
    rerender(<Segmented options={OPTIONS} value="cancelled" onChange={onChange} label="Filter" />);
    radios[2].focus();
    await user.keyboard('{ArrowRight}');
    expect(onChange).toHaveBeenCalledWith('all');

    onChange.mockClear();
    await user.keyboard('{End}');
    expect(onChange).toHaveBeenCalledWith('cancelled');

    onChange.mockClear();
    await user.keyboard('{Home}');
    expect(onChange).toHaveBeenCalledWith('all');
  });
});
