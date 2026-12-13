import { useCallback, useEffect, useMemo, useState } from 'react';
import { http, setAuthHandlers } from '../api/http.js';
import { AuthContext } from './AuthContext.js';
import { clearSession, readSession, writeSession } from './sessionStorage.js';

/** Holds the current user session, defaulting to anonymous when no session is stored. */
export function AuthProvider({ children }) {
  const [session, setSession] = useState(() => readSession());

  useEffect(() => {
    setAuthHandlers({
      onSessionChange: (next) => setSession(next),
      onAuthFailure: () => setSession(null),
    });
    return () => setAuthHandlers({});
  }, []);

  const login = useCallback(async ({ email, password }) => {
    const data = await http('/api/auth/login', { method: 'POST', body: { email, password }, auth: 'none' });
    writeSession(data);
    setSession(data);
    return data.user;
  }, []);

  const register = useCallback(async ({ name, email, password }) => {
    const data = await http('/api/auth/register', { method: 'POST', body: { name, email, password }, auth: 'none' });
    writeSession(data);
    setSession(data);
    return data.user;
  }, []);

  const logout = useCallback(() => {
    clearSession();
    setSession(null);
  }, []);

  const value = useMemo(
    () => ({
      user: session?.user ?? null,
      isAuthenticated: Boolean(session?.access && session?.user),
      isAdmin: Boolean(session?.user?.is_staff),
      login,
      register,
      logout,
    }),
    [session, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
