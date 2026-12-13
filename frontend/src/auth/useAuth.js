import { useContext } from 'react';
import { AuthContext } from './AuthContext.js';

/** Access current authentication state and actions from AuthProvider. */
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
