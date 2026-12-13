import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../../auth/AuthProvider.jsx';
import { installFetchStub } from '../../test/fetchStub.js';
import { AuthPage, resolveSafeNext } from './AuthPage.jsx';

describe('AuthPage', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('blocks external open-redirect URLs in ?next=', () => {
    expect(resolveSafeNext('https://evil.com')).toBe('/');
    expect(resolveSafeNext('//evil.com')).toBe('/');
    expect(resolveSafeNext('/checkout/7?tickets=2')).toBe('/checkout/7?tickets=2');
  });

  it('logs in and redirects to safe ?next= destination', async () => {
    const user = userEvent.setup();
    installFetchStub(() => ({
      body: {
        access: 'acc-1',
        refresh: 'ref-1',
        user: { id: 1, name: 'Asha', email: 'a@x.com', is_staff: false },
      },
    }));

    render(
      <MemoryRouter initialEntries={['/login?next=%2Fcheckout%2F7%3Ftickets%3D2']}>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<AuthPage mode="login" />} />
            <Route path="/checkout/:id" element={<div>Checkout Destination</div>} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    );

    await user.type(screen.getByLabelText('Email'), 'a@x.com');
    await user.type(screen.getByLabelText('Password'), 'Secret123!');
    await user.click(within(screen.getByRole('main')).getByRole('button', { name: 'Log in' }));
    await waitFor(() => expect(screen.getByText('Checkout Destination')).toBeInTheDocument());
  });

  it('shows backend field errors on register failure', async () => {
    const user = userEvent.setup();
    installFetchStub(() => ({
      status: 400,
      body: {
        error: {
          code: 'validation_error',
          message: 'Invalid input.',
          fields: { email: ['A user with this email already exists.'] },
        },
      },
    }));

    render(
      <MemoryRouter initialEntries={['/register']}>
        <AuthProvider>
          <Routes>
            <Route path="/register" element={<AuthPage mode="register" />} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    );

    await user.type(screen.getByLabelText('Name'), 'Asha');
    await user.type(screen.getByLabelText('Email'), 'a@x.com');
    await user.type(screen.getByLabelText('Password'), 'Secret123!');
    await user.click(within(screen.getByRole('main')).getByRole('button', { name: 'Sign up' }));
    await waitFor(() =>
      expect(screen.getByText('A user with this email already exists.')).toBeInTheDocument()
    );
  });
});
