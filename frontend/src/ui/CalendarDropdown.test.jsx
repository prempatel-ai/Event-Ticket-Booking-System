import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';
import { CalendarDropdown } from './CalendarDropdown.jsx';

describe('CalendarDropdown', () => {
  test('opens a list, shows the active value, and reports the choice', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <CalendarDropdown
        aria-label="Choose the Year"
        value={2026}
        onChange={onChange}
        options={[
          { value: 2027, label: '2027' },
          { value: 2026, label: '2026' },
        ]}
      />
    );
    const trigger = screen.getByRole('button', { name: 'Choose the Year' });
    expect(trigger).toHaveTextContent('2026');
    await user.click(trigger);
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    expect(screen.getAllByRole('option')).toHaveLength(2);
    await user.click(screen.getByRole('option', { name: '2027' }));
    expect(onChange).toHaveBeenCalledWith({ target: { value: 2027 } });
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });
});
