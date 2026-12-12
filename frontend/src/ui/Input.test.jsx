import { createRef } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test } from 'vitest';
import { Input } from './Input.jsx';

describe('Input', () => {
  test('leadingIcon adds left padding and hides icon from assistive tech', () => {
    const { container } = render(
      <Input leadingIcon="search" aria-label="Search events" placeholder="Search" />
    );
    const input = screen.getByLabelText('Search events');
    expect(input.className).toContain('pl-[42px]');
    const svg = container.querySelector('svg');
    expect(svg).toHaveAttribute('aria-hidden', 'true');
  });

  test('is controlled and uncontrolled safe and forwards ref', async () => {
    const user = userEvent.setup();
    const ref = createRef();
    render(<Input ref={ref} aria-label="City" defaultValue="Pune" />);
    const input = screen.getByLabelText('City');
    expect(ref.current).toBe(input);
    expect(input).toHaveValue('Pune');
    await user.clear(input);
    await user.type(input, 'Mumbai');
    expect(input).toHaveValue('Mumbai');
  });
});
