import { useCallback, useEffect, useMemo, useState } from 'react';
import { http, setAuthHandlers } from '../api/http.js';
import { authApi } from './authApi.js';
import { AuthContext } from './AuthContext.js';
import { clearSession, readSession, writeSession } from './sessionStorage.js';

function useSessionActions(setSession) {
  const apply = useCallback((data) => {
    writeSession(data);
    setSession(data);
    return data.user;
  }, [setSession]);

  const login = useCallback((body) => http('/api/auth/login', { method: 'POST', body, auth: 'none' }).then(apply), [apply]);
  const register = useCallback((body) => http('/api/auth/register', { method: 'POST', body, auth: 'none' }).then(apply), [apply]);
  const loginWithGoogle = useCallback((idToken) => authApi.google(idToken).then(apply), [apply]);
  const logout = useCallback(() => { clearSession(); setSession(null); }, [setSession]);

  return { login, register, loginWithGoogle, logout };
}

/** Holds the current user session, defaulting to anonymous when no session is stored. */
export function AuthProvider({ children }) {
  const [session, setSession] = useState(() => readSession());
  const actions = useSessionActions(setSession);

  useEffect(() => {
    setAuthHandlers({ onSessionChange: setSession, onAuthFailure: () => setSession(null) });
    return () => setAuthHandlers({});
  }, []);

  const value = useMemo(
    () => ({
      user: session?.user ?? null,
      isAuthenticated: Boolean(session?.access && session?.user),
      isAdmin: Boolean(session?.user?.is_staff),
      ...actions,
    }),
    [session, actions]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
