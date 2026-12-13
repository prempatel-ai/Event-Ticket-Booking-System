import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, test } from 'vitest';
import App from './App.jsx';
import { writeSession } from './auth/sessionStorage.js';
import { installFetchStub } from './test/fetchStub.js';

describe('App routing', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  test('root renders public Upcoming events page', async () => {
    installFetchStub(() => ({ body: [] }));
    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>
    );
    expect(await screen.findByRole('heading', { level: 1, name: 'Upcoming events' })).toBeInTheDocument();
  });

  test('unknown route shows NotFoundPage', () => {
    render(
      <MemoryRouter initialEntries={['/does-not-exist']}>
        <App />
      </MemoryRouter>
    );
    expect(screen.getByRole('heading', { level: 1, name: 'Page not found' })).toBeInTheDocument();
  });

  test('admin routes render their matching page title when signed in as admin', async () => {
    writeSession({
      access: 'adm-1',
      refresh: 'ref-1',
      user: { id: 1, name: 'Admin', email: 'admin@example.com', is_staff: true },
    });
    const cases = [
      ['/admin', /Good events, sold out\.|Overview/],
      ['/admin/events', 'Events'],
      ['/admin/bookings', 'Bookings'],
      ['/admin/check-in', 'Gate check-in'],
    ];
    for (const [route, title] of cases) {
      const { unmount } = render(
        <MemoryRouter initialEntries={[route]}>
          <App />
        </MemoryRouter>
      );
      expect(await screen.findByRole('heading', { level: 1, name: title })).toBeInTheDocument();
      unmount();
    }
  });
});
