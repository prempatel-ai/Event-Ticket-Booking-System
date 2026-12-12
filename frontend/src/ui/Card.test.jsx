import { createRef } from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { Card } from './Card.jsx';

describe('Card', () => {
  test('card padding variants apply exact token spacing', () => {
    const ref = createRef();
    const { rerender } = render(
      <Card ref={ref} data-testid="card">
        Body
      </Card>
    );
    const el = screen.getByTestId('card');
    expect(ref.current).toBe(el);
    expect(el.className).toContain('p-6');
    expect(el.className).toContain('bg-surface');
    expect(el.className).toContain('border-line');
    expect(el.className).toContain('rounded-12');

    rerender(
      <Card data-testid="card" padding="md" as="section">
        Body
      </Card>
    );
    expect(screen.getByTestId('card').tagName).toBe('SECTION');
    expect(screen.getByTestId('card').className).toContain('p-4');

    rerender(
      <Card data-testid="card" padding="none">
        Body
      </Card>
    );
    expect(screen.getByTestId('card').className).toContain('p-0');
  });
});
