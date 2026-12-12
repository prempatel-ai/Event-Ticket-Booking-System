import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, test } from 'vitest';
import { NavItem } from './NavItem.jsx';

describe('NavItem', () => {
  test('active item has aria-current page and active classes; inactive has none', () => {
    render(
      <MemoryRouter initialEntries={['/admin/events']}>
        <NavItem to="/admin" end icon="grid">
          Overview
        </NavItem>
        <NavItem to="/admin/events" icon="calendar" count={12}>
          Events
        </NavItem>
      </MemoryRouter>
    );
    const overview = screen.getByRole('link', { name: 'Overview' });
    const events = screen.getByRole('link', { name: /Events/i });

    expect(overview).not.toHaveAttribute('aria-current');
    expect(overview.className).toContain('text-ink-2');
    expect(overview.querySelector('svg').getAttribute('class')).toContain('text-subtle');

    expect(events).toHaveAttribute('aria-current', 'page');
    expect(events.className).toContain('bg-surface');
    expect(events.className).toContain('shadow-nav');
    expect(events.className).toContain('font-bold');
    expect(events.querySelector('svg').getAttribute('class')).toContain('text-brand');
    expect(screen.getByText('12')).toBeInTheDocument();
  });
});
