import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { Muted } from './Muted.jsx';

describe('Muted', () => {
  test('renders muted text across size variants', () => {
    const { rerender } = render(<Muted>Administrator</Muted>);
    expect(screen.getByText('Administrator').className).toContain('text-14');
    expect(screen.getByText('Administrator').className).toContain('text-muted');

    rerender(<Muted size="sm">Subnote</Muted>);
    expect(screen.getByText('Subnote').className).toContain('text-13');

    rerender(<Muted size="xs">Micro</Muted>);
    expect(screen.getByText('Micro').className).toContain('text-12');
  });
});
