import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../../auth/AuthProvider.jsx';
import { writeSession } from '../../auth/sessionStorage.js';
import { UserLayout } from './UserLayout.jsx';

describe('UserLayout', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('shows Log in and Sign up when anonymous and never shows fake AK avatar', () => {
    render(
      <MemoryRouter>
        <AuthProvider>
          <UserLayout showFilters searchQuery="" onSearchChange={vi.fn()} city="" cities={['Pune']} onCityChange={vi.fn()}>
            <div>Content</div>
          </UserLayout>
        </AuthProvider>
      </MemoryRouter>
    );
    expect(screen.getByRole('button', { name: 'Log in' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sign up' })).toBeInTheDocument();
    expect(screen.queryByText('AK')).not.toBeInTheDocument();
  });

  it('shows user name and logs out cleanly when signed in', async () => {
    const user = userEvent.setup();
    writeSession({
      access: 'acc-1',
      refresh: 'ref-1',
      user: { id: 1, name: 'Maya Rao', email: 'maya@example.com', is_staff: false },
    });
    render(
      <MemoryRouter>
        <AuthProvider>
          <UserLayout>
            <div>Content</div>
          </UserLayout>
        </AuthProvider>
      </MemoryRouter>
    );
    expect(screen.getByText('Maya Rao')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Account menu' }));
    await user.click(screen.getByRole('menuitem', { name: 'Log out' }));
    expect(screen.getByRole('button', { name: 'Log in' })).toBeInTheDocument();
  });
});
