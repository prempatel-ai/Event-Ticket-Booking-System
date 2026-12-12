import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test } from 'vitest';
import { Calendar } from './Calendar.jsx';

describe('Calendar', () => {
  test('renders custom month/year dropdowns above an interactive grid', async () => {
    const user = userEvent.setup();
    render(
      <Calendar
        mode="single"
        selected={new Date(2026, 11, 12)}
        defaultMonth={new Date(2026, 11, 12)}
      />
    );
    expect(screen.getByRole('grid')).toBeInTheDocument();
    expect(screen.getAllByRole('gridcell').length).toBeGreaterThan(27);
    await user.click(screen.getByRole('button', { name: /choose the month/i }));
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    expect(screen.getAllByRole('option')).toHaveLength(12);
  });
});
