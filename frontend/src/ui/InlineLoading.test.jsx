import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { InlineLoading } from './InlineLoading.jsx';

describe('InlineLoading', () => {
  test('renders status text', () => {
    render(<InlineLoading label="Loading events…" />);
    expect(screen.getByRole('status')).toHaveTextContent('Loading events…');
  });
});
