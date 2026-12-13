import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from './AuthProvider.jsx';
import { RequireAdmin } from './RequireAdmin.jsx';
import { RequireAuth } from './RequireAuth.jsx';
import { writeSession } from './sessionStorage.js';
import { useAuth } from './useAuth.js';

function AuthStatusProbe() {
  const { user, isAuthenticated, login, logout } = useAuth();
  return (
    <div>
      <span data-testid="status">{isAuthenticated ? user.email : 'anonymous'}</span>
      <button type="button" onClick={() => login({ email: 'a@x.com', password: 'pw' })}>
        do-login
      </button>
      <button type="button" onClick={logout}>
        do-logout
      </button>
    </div>
  );
}

describe('AuthProvider and route guards', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('starts anonymous when localStorage is empty and updates on login/logout', async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          access: 'acc-1',
          refresh: 'ref-1',
          user: { id: 1, name: 'Asha', email: 'a@x.com', is_staff: false },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );

    render(
      <AuthProvider>
        <AuthStatusProbe />
      </AuthProvider>
    );
    expect(screen.getByTestId('status')).toHaveTextContent('anonymous');

    await user.click(screen.getByText('do-login'));
    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('a@x.com'));

    await user.click(screen.getByText('do-logout'));
    expect(screen.getByTestId('status')).toHaveTextContent('anonymous');
  });

  it('redirects unauthenticated users from RequireAuth to /login?next=...', () => {
    render(
      <MemoryRouter initialEntries={['/bookings?tab=upcoming']}>
        <AuthProvider>
          <Routes>
            <Route
              path="/bookings"
              element={
                <RequireAuth>
                  <div>Bookings Private</div>
                </RequireAuth>
              }
            />
            <Route path="/login" element={<div>Login Page</div>} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    );
    expect(screen.getByText('Login Page')).toBeInTheDocument();
  });

  it('redirects non-staff users from RequireAdmin to /', () => {
    writeSession({
      access: 'acc-1',
      refresh: 'ref-1',
      user: { id: 1, name: 'Asha', email: 'a@x.com', is_staff: false },
    });
    render(
      <MemoryRouter initialEntries={['/admin']}>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<div>Public Home</div>} />
            <Route
              path="/admin"
              element={
                <RequireAdmin>
                  <div>Admin Secret</div>
                </RequireAdmin>
              }
            />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    );
    expect(screen.getByText('Public Home')).toBeInTheDocument();
  });
});
