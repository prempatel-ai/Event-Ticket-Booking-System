import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { Avatar } from './Avatar.jsx';

describe('Avatar', () => {
  test('renders avatar sizes and initials', () => {
    const { rerender } = render(<Avatar initials="AD" size={40} />);
    let el = screen.getByText('AD');
    expect(el.className).toContain('w-10');
    expect(el.className).toContain('font-bold');

    rerender(<Avatar initials="RJ" size={36} />);
    el = screen.getByText('RJ');
    expect(el.className).toContain('w-9');
    expect(el.className).toContain('text-13');
    expect(el.className).toContain('font-semibold');
  });
});
