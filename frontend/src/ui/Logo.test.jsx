import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { Logo } from './Logo.jsx';

describe('Logo', () => {
  test('renders 40px and 32px logo sizes with EH tile and EventHub wordmark', () => {
    const { rerender } = render(<Logo size={40} />);
    expect(screen.getByText('EH').className).toContain('w-10');
    expect(screen.getByText('EventHub').className).toContain('text-22');

    rerender(<Logo size={32} />);
    expect(screen.getByText('EH').className).toContain('w-8');
    expect(screen.getByText('EventHub').className).toContain('text-17');
  });
});
