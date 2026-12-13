import { useEffect, useState } from 'react';

const GIS_SRC = 'https://accounts.google.com/gsi/client';
let loadPromise = null;

/** Reset cached script loader promise (tests only). */
export function resetGoogleScriptLoader() {
  loadPromise = null;
}

function loadGoogleScript() {
  if (typeof window === 'undefined') return Promise.reject(new Error('No window'));
  if (window.google?.accounts?.id) return Promise.resolve();
  if (!loadPromise) {
    loadPromise = new Promise((resolve, reject) => {
      const existing = document.head.querySelector(`script[src="${GIS_SRC}"]`);
      const script = existing || document.createElement('script');
      script.src = GIS_SRC;
      script.async = true;
      script.addEventListener('load', () => resolve(), { once: true });
      script.addEventListener('error', () => reject(new Error('GIS load failed')), { once: true });
      if (!existing) document.head.appendChild(script);
    });
  }
  return loadPromise;
}

/** Lazily load Google Identity Services once when a Google client ID is configured. */
export function useGoogleIdentity(clientId) {
  const [status, setStatus] = useState({ ready: false, failed: false });

  useEffect(() => {
    if (!clientId) return undefined;
    let active = true;
    loadGoogleScript()
      .then(() => active && setStatus({ ready: true, failed: false }))
      .catch(() => active && setStatus({ ready: false, failed: true }));
    return () => { active = false; };
  }, [clientId]);

  return status;
}
