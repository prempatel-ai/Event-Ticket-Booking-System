import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, test } from 'vitest';
import { TabItem } from './TabItem.jsx';

describe('TabItem', () => {
  test('tab item switches active and inactive colors', () => {
    render(
      <MemoryRouter initialEntries={['/admin']}>
        <TabItem to="/admin" end icon="grid">
          Overview
        </TabItem>
        <TabItem to="/admin/events" icon="calendar">
          Events
        </TabItem>
      </MemoryRouter>
    );
    const overview = screen.getByRole('link', { name: 'Overview' });
    const events = screen.getByRole('link', { name: 'Events' });
    expect(overview).toHaveAttribute('aria-current', 'page');
    expect(overview.className).toContain('text-brand');
    expect(events).not.toHaveAttribute('aria-current');
    expect(events.className).toContain('text-muted');
  });
});
