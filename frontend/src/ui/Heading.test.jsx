import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { PageTitle, SectionTitle } from './Heading.jsx';

describe('Heading', () => {
  test('page title is an h1 with responsive size classes', () => {
    render(<PageTitle>Overview</PageTitle>);
    const h1 = screen.getByRole('heading', { level: 1, name: 'Overview' });
    expect(h1.className).toContain('text-30');
    expect(h1.className).toContain('md:text-40');
    expect(h1.className).toContain('font-semibold');
  });

  test('section title is an h2', () => {
    render(<SectionTitle>Bookings this week</SectionTitle>);
    const h2 = screen.getByRole('heading', { level: 2, name: 'Bookings this week' });
    expect(h2.className).toContain('text-16');
    expect(h2.className).toContain('md:text-18');
    expect(h2.className).toContain('font-bold');
  });
});
