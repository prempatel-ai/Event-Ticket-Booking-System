import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, test } from 'vitest';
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
  });

  test('registers a new account and redirects to /', async () => {
    const user = userEvent.setup();
    renderAuth('/register');

    expect(screen.getByRole('heading', { name: 'Create an account' })).toBeInTheDocument();
    await user.type(screen.getByLabelText('First Name'), 'Asha');
    await user.type(screen.getByLabelText('Last Name'), 'Kapoor');
    await user.type(screen.getByLabelText('Email'), 'asha@example.com');
    await user.type(screen.getByLabelText('Password'), 'secret123');
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    expect(await screen.findByText('Events Home')).toBeInTheDocument();
    expect(getAuthToken()).toBeTruthy();
  });

  test('logs in an existing user and redirects to /', async () => {
    const user = userEvent.setup();
    renderAuth('/login');

    expect(screen.getByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
    await user.type(screen.getByLabelText('Email'), 'asha@example.com');
    await user.type(screen.getByLabelText('Password'), 'secret123');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByText('Events Home')).toBeInTheDocument();
    expect(getAuthToken()).toBeTruthy();
  });
});
