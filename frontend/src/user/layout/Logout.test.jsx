import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../../App.jsx';
import { readSession, writeSession } from '../../auth/sessionStorage.js';
import { installFetchStub } from '../../test/fetchStub.js';

function seedUserSession() {
  writeSession({
    access: 'acc-1',
    refresh: 'ref-1',
    user: { id: 1, name: 'Maya Rao', email: 'maya@example.com', is_staff: false },
  });
}

describe('Logout flow', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('logs out from protected /bookings to / with anonymous header and cleared storage', async () => {
    const user = userEvent.setup();
    seedUserSession();
    installFetchStub((url) => {
      if (url === '/api/bookings/me') return { body: [] };
      return { body: [] };
    });

    render(
      <MemoryRouter initialEntries={['/bookings']}>
        <App />
      </MemoryRouter>
    );

    await waitFor(() => expect(screen.getByText('Maya Rao')).toBeInTheDocument());
    await user.click(screen.getByRole('button', { name: 'Account menu' }));
    await user.click(screen.getByRole('menuitem', { name: 'Log out' }));

    await waitFor(() =>
      expect(screen.getByRole('heading', { level: 1, name: 'Upcoming events' })).toBeInTheDocument()
    );
    expect(readSession()).toBeNull();
    expect(screen.getByRole('button', { name: 'Log in' })).toBeInTheDocument();
  });

  it('logs out with keyboard Enter and Space and stays on public /', async () => {
    const user = userEvent.setup();
    seedUserSession();
    installFetchStub(() => ({ body: [] }));

    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>
    );

    await waitFor(() => expect(screen.getByText('Maya Rao')).toBeInTheDocument());
    const menuBtn = screen.getByRole('button', { name: 'Account menu' });
    menuBtn.focus();
    await user.keyboard('{Enter}');
    await user.keyboard('{End}');
    await user.keyboard(' ');

    await waitFor(() => expect(screen.getByRole('button', { name: 'Log in' })).toBeInTheDocument());
    expect(readSession()).toBeNull();
  });
});
