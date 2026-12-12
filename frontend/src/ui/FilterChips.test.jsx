import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';
import { FilterChips } from './FilterChips.jsx';

const OPTIONS = [
  { value: '', label: 'All', count: 12 },
  { value: 'upcoming', label: 'Upcoming', count: 7 },
  { value: 'sold_out', label: 'Sold out', count: 2 },
];

describe('FilterChips', () => {
  test('renders options with counts, aria-checked, and keyboard navigation', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<FilterChips label="Status" options={OPTIONS} value="" onChange={onChange} />);

    const group = screen.getByRole('radiogroup', { name: 'Status' });
    expect(group).toBeInTheDocument();
    const radios = screen.getAllByRole('radio');
    expect(radios).toHaveLength(3);
    expect(radios[0]).toHaveAttribute('aria-checked', 'true');
    expect(radios[0]).toHaveTextContent('All');
    expect(radios[0]).toHaveTextContent('12');

    radios[0].focus();
    await user.keyboard('{ArrowRight}');
    expect(onChange).toHaveBeenCalledWith('upcoming');
  });
});
