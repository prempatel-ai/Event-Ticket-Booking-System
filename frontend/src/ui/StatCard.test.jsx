import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { StatCard } from './StatCard.jsx';

describe('StatCard', () => {
  test('renders label, value, and caption', () => {
    render(<StatCard label="Seats sold" value="1,840" caption="77% of 2,400" />);
    expect(screen.getByText('Seats sold')).toBeInTheDocument();
    expect(screen.getByText('1,840')).toBeInTheDocument();
    expect(screen.getByText('77% of 2,400')).toBeInTheDocument();
  });
});
