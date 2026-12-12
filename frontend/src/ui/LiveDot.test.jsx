import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { LiveDot } from './LiveDot.jsx';

describe('LiveDot', () => {
  test('uses live token color and is decorative', () => {
    render(<LiveDot />);
    const dot = screen.getByText('●');
    expect(dot.className).toContain('text-live');
    expect(dot).toHaveAttribute('aria-hidden', 'true');
  });
});
