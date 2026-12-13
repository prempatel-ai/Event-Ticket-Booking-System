import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './useAuth.js';

/** Guard /admin/* routes so anonymous users go to /login and non-staff users go to /. */
export function RequireAdmin({ children }) {
  const { isAuthenticated, isAdmin } = useAuth();
  const location = useLocation();
  if (!isAuthenticated) {
    const next = encodeURIComponent(`${location.pathname}${location.search}`);
    return <Navigate to={`/login?next=${next}`} replace />;
  }
  if (!isAdmin) return <Navigate to="/" replace />;
  return children;
}
