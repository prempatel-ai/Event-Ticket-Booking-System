import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, test } from 'vitest';
import { TextLink } from './TextLink.jsx';

describe('TextLink', () => {
  test('renders router Link for internal paths and anchor for external urls', () => {
    render(
      <MemoryRouter>
        <TextLink to="/admin/events">View all</TextLink>
        <TextLink href="https://example.com">Docs</TextLink>
      </MemoryRouter>
    );
    const internal = screen.getByRole('link', { name: 'View all' });
    expect(internal).toHaveAttribute('href', '/admin/events');
    expect(internal.className).toContain('text-brand-ink');
    expect(internal.className).toContain('font-bold');

    const external = screen.getByRole('link', { name: 'Docs' });
    expect(external).toHaveAttribute('href', 'https://example.com');
  });
});
