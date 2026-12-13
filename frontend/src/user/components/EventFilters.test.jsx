import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { DEFAULT_FILTERS } from '../model/filters.js';
import { EventFilters } from './EventFilters.jsx';

describe('EventFilters', () => {
  it('uses popover menus instead of native select elements', () => {
    const { container } = render(
      <EventFilters filters={DEFAULT_FILTERS} onChange={vi.fn()} onReset={vi.fn()} hasActiveFilters={false} />
    );
    expect(container.querySelector('select')).toBeNull();
    expect(screen.getByRole('button', { name: /^Date:/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Price/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Sort:/i })).toBeInTheDocument();
  });

  it('applies valid custom price range and rejects inverted range', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <EventFilters filters={DEFAULT_FILTERS} onChange={onChange} onReset={vi.fn()} hasActiveFilters={false} />
    );

    await user.click(screen.getByRole('button', { name: /Price/i }));
    await user.type(screen.getByLabelText('Min price'), '800');
    await user.type(screen.getByLabelText('Max price'), '200');
    await user.click(screen.getByRole('button', { name: 'Apply' }));
    expect(screen.getByText(/Min price cannot exceed max price/i)).toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();

    await user.clear(screen.getByLabelText('Max price'));
    await user.type(screen.getByLabelText('Max price'), '1200');
    await user.click(screen.getByRole('button', { name: 'Apply' }));
    expect(onChange).toHaveBeenCalledWith({ pricePreset: 'custom', minPrice: '800', maxPrice: '1200' });
  });
});
