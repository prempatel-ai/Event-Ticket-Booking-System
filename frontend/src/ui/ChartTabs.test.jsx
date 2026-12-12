import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';
import { ChartTabs } from './ChartTabs.jsx';

describe('ChartTabs', () => {
  test('renders options with totals and toggles selection', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <ChartTabs
        label="Booking channel"
        value="online"
        onChange={onChange}
        options={[
          { value: 'online', label: 'Online', total: '2,000' },
          { value: 'mobile', label: 'Mobile', total: '1,426' },
        ]}
      />
    );
    const group = screen.getByRole('radiogroup', { name: 'Booking channel' });
    expect(group).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /Online/i })).toHaveAttribute('aria-checked', 'true');
    await user.click(screen.getByRole('radio', { name: /Mobile/i }));
    expect(onChange).toHaveBeenCalledWith('mobile');
  });
});
