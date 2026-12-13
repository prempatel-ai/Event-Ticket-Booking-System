import { useEffect, useRef, useState } from 'react';
import { useAuth } from './useAuth.js';
import { useGoogleIdentity } from './useGoogleIdentity.js';

function mountGisButton(container, clientId, onCredential) {
  const width = Math.min(400, Math.max(240, container.clientWidth || 356));
  window.google.accounts.id.initialize({
    client_id: clientId,
    ux_mode: 'popup',
    use_fedcm_for_prompt: true,
    callback: onCredential,
  });
  container.innerHTML = '';
  window.google.accounts.id.renderButton(container, {
    type: 'standard',
    theme: 'outline',
    size: 'large',
    text: 'continue_with',
    shape: 'rectangular',
    logo_alignment: 'left',
    width,
  });
}

/** Render the official Google Sign-In button when VITE_GOOGLE_CLIENT_ID is configured. */
export function GoogleSignInButton({
  clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID || '',
  onSuccess,
  onError,
}) {
  const { loginWithGoogle } = useAuth();
  const { ready, failed } = useGoogleIdentity(clientId);
  const containerRef = useRef(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!ready || !clientId || !containerRef.current || !window.google?.accounts?.id) return;
    mountGisButton(containerRef.current, clientId, async ({ credential }) => {
      setBusy(true);
      try {
        onSuccess?.(await loginWithGoogle(credential));
      } catch (err) {
        onError?.(err);
        setBusy(false);
      }
    });
  }, [ready, clientId, loginWithGoogle, onSuccess, onError]);

  if (!clientId) return null;
  if (failed) return <p className="text-13 text-muted text-center">Google sign-in is unavailable right now. Use email instead.</p>;
  return (
    <div className="space-y-2">
      {busy && <p className="text-13 text-muted text-center">Signing in with Google…</p>}
      <div ref={containerRef} className={busy ? 'pointer-events-none opacity-60' : 'flex justify-center'} />
    </div>
  );
}
