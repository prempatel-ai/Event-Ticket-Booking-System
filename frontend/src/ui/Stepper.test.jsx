import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, test } from 'vitest';
import { Stepper } from './Stepper.jsx';

function ControlledStepper({ initial = 50, min = 1, max = 100 }) {
  const [val, setVal] = useState(initial);
  return <Stepper value={val} onChange={setVal} min={min} max={max} />;
}

describe('Stepper', () => {
  test('increments, decrements, respects min/max, rejects non-digits, and clamps on blur', async () => {
    const user = userEvent.setup();
    render(<ControlledStepper initial={50} min={1} max={52} />);

    const fewer = screen.getByRole('button', { name: 'Fewer' });
    const more = screen.getByRole('button', { name: 'More' });
    const input = screen.getByRole('textbox', { name: 'Seats to add' });

    await user.click(more);
    expect(input).toHaveValue('51');
    await user.click(more);
    expect(input).toHaveValue('52');
    await user.click(more);
    expect(input).toHaveValue('52');

    await user.click(fewer);
    expect(input).toHaveValue('51');

    await user.clear(input);
    await user.type(input, 'abc999');
    expect(input).toHaveValue('999');
    await user.tab();
    expect(input).toHaveValue('52');
  });
});
