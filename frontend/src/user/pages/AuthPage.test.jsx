import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { clearAuthSession, getAuthToken } from '../../api/httpClient.js';
import { ToastProvider } from '../../ui/index.js';
import { AuthPage } from './AuthPage.jsx';

function renderAuth(initialEntry) {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <ToastProvider>
        <Routes>
          <Route path="/login" element={<AuthPage mode="login" />} />
          <Route path="/register" element={<AuthPage mode="register" />} />
          <Route path="/" element={<div>Events Home</div>} />
        </Routes>
      </ToastProvider>
    </MemoryRouter>
  );
}

describe('AuthPage (Login & Register)', () => {
  beforeEach(() => {
    clearAuthSession();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    clearAuthSession();
  });

  test('registers a new account via backend and redirects to /', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ access: 'jwt-reg', user: { id: 1, email: 'asha@example.com' } }), {
        status: 201,
        headers: { 'Content-Type': 'application/json' },
      })
    );
    const user = userEvent.setup();
    renderAuth('/register');

    await user.type(screen.getByLabelText('First Name'), 'Asha');
    await user.type(screen.getByLabelText('Last Name'), 'Kapoor');
    await user.type(screen.getByLabelText('Email'), 'asha@example.com');
    await user.type(screen.getByLabelText('Password'), 'secret123');
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    expect(await screen.findByText('Events Home')).toBeInTheDocument();
    expect(getAuthToken()).toBe('jwt-reg');
  });

  test('rejects wrong password from backend and displays error message', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ code: 'invalid_credentials', message: 'Invalid email or password.' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      })
    );
    const user = userEvent.setup();
    renderAuth('/login');

    await user.type(screen.getByLabelText('Email'), 'asha@example.com');
    await user.type(screen.getByLabelText('Password'), 'wrongpass');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByText('Invalid email or password.')).toBeInTheDocument();
    expect(getAuthToken()).toBe('');
  });
});
