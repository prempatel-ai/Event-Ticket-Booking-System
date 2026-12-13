import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './useAuth.js';

/** Redirect anonymous visitors to /login while preserving the intended destination in ?next=. */
export function RequireAuth({ children }) {
  const { isAuthenticated } = useAuth();
  const location = useLocation();
  if (!isAuthenticated) {
    const next = encodeURIComponent(`${location.pathname}${location.search}`);
    return <Navigate to={`/login?next=${next}`} replace />;
  }
  return children;
}
