import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, test } from 'vitest';
import App from './App.jsx';

describe('App routing', () => {
  test('root redirects to /admin', async () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>
    );
    expect(
      await screen.findByRole('heading', { level: 1, name: /Good events, sold out\.|Overview/ })
    ).toBeInTheDocument();
  });

  test('unknown route shows NotFoundPage', () => {
    render(
      <MemoryRouter initialEntries={['/does-not-exist']}>
        <App />
      </MemoryRouter>
    );
    expect(screen.getByRole('heading', { level: 1, name: 'Page not found' })).toBeInTheDocument();
  });

  test('admin routes render their matching page title', async () => {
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
