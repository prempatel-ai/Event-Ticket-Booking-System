import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Checkbox } from './Checkbox.jsx';

describe('Checkbox', () => {
  it('renders label and toggles checked state via onChange', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Checkbox label="Available only" checked={false} onChange={onChange} />);
    const box = screen.getByRole('checkbox', { name: 'Available only' });
    expect(box).not.toBeChecked();
    await user.click(box);
    expect(onChange).toHaveBeenCalledWith(true);
  });
});
