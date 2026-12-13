import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { installFetchStub } from '../test/fetchStub.js';
import { AuthProvider } from './AuthProvider.jsx';
import { GoogleSignInButton } from './GoogleSignInButton.jsx';
import { resetGoogleScriptLoader } from './useGoogleIdentity.js';

describe('GoogleSignInButton', () => {
  beforeEach(() => {
    localStorage.clear();
    resetGoogleScriptLoader();
    delete window.google;
    document.head.querySelectorAll('script[src*="accounts.google.com"]').forEach((s) => s.remove());
    vi.restoreAllMocks();
  });

  it('renders nothing when clientId is empty', () => {
    const { container } = render(
      <MemoryRouter>
        <AuthProvider>
          <GoogleSignInButton clientId="" onError={vi.fn()} onSuccess={vi.fn()} />
        </AuthProvider>
      </MemoryRouter>
    );
    expect(container.firstChild).toBeNull();
  });

  it('initializes GIS without prompt() and posts credential to /api/auth/google', async () => {
    let capturedConfig;
    const promptSpy = vi.fn();
    const renderButtonSpy = vi.fn();
    window.google = {
      accounts: {
        id: {
          initialize: vi.fn((cfg) => { capturedConfig = cfg; }),
          renderButton: renderButtonSpy,
          prompt: promptSpy,
        },
      },
    };
    const fetchSpy = installFetchStub(() => ({
      body: {
        access: 'acc-g',
        refresh: 'ref-g',
        user: { id: 9, name: 'Gina', email: 'gina@example.com', is_staff: false },
      },
    }));
    const onSuccess = vi.fn();

    render(
      <MemoryRouter>
        <AuthProvider>
          <GoogleSignInButton clientId="client-abc" onError={vi.fn()} onSuccess={onSuccess} />
        </AuthProvider>
      </MemoryRouter>
    );

    const script = document.head.querySelector('script[src="https://accounts.google.com/gsi/client"]');
    script?.dispatchEvent(new Event('load'));

    await waitFor(() => expect(renderButtonSpy).toHaveBeenCalledTimes(1));
    expect(promptSpy).not.toHaveBeenCalled();
    expect(renderButtonSpy.mock.calls[0][1]).toMatchObject({
      type: 'standard',
      theme: 'outline',
      size: 'large',
      text: 'continue_with',
    });

    await capturedConfig.callback({ credential: 'google-jwt-123' });
    await waitFor(() => expect(onSuccess).toHaveBeenCalled());
    expect(fetchSpy.mock.calls[0][0]).toBe('/api/auth/google');
  });

  it('shows fallback text when script fails to load', async () => {
    render(
      <MemoryRouter>
        <AuthProvider>
          <GoogleSignInButton clientId="client-abc" onError={vi.fn()} onSuccess={vi.fn()} />
        </AuthProvider>
      </MemoryRouter>
    );
    const script = document.head.querySelector('script[src="https://accounts.google.com/gsi/client"]');
    script.dispatchEvent(new Event('error'));
    await waitFor(() =>
      expect(screen.getByText(/Google sign-in is unavailable right now/i)).toBeInTheDocument()
    );
  });
});
