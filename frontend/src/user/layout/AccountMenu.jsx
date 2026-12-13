import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../auth/useAuth.js';
import { initials } from '../../lib/format.js';
import { Avatar, Button, Menu, TextLink } from '../../ui/index.js';

const PROTECTED_PREFIXES = ['/bookings', '/checkout', '/admin'];

/** Header account controls: Log in / Sign up when anonymous, user menu when signed in. */
export function AccountMenu() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  if (!isAuthenticated) {
    return (
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="sm" onClick={() => navigate('/login')}>
          Log in
        </Button>
        <Button variant="primary" size="sm" onClick={() => navigate('/register')}>
          Sign up
        </Button>
      </div>
    );
  }

  const handleLogout = () => {
    logout();
    if (PROTECTED_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
      navigate('/', { replace: true });
    }
  };

  const items = [
    { id: 'bookings', label: 'My bookings', onSelect: () => navigate('/bookings') },
    ...(isAdmin ? [{ id: 'admin', label: 'Admin console', onSelect: () => navigate('/admin') }] : []),
    { id: 'logout', label: 'Log out', onSelect: handleLogout },
  ];

  return (
    <div className="flex items-center gap-3">
      <TextLink to="/bookings" className="hidden sm:inline text-13 font-medium">
        My bookings
      </TextLink>
      <div className="flex items-center gap-2">
        <Avatar initials={initials(user.name || user.email)} size="sm" />
        <span className="hidden md:inline text-13 font-medium text-ink">{user.name}</span>
        <Menu label="Account menu" items={items} />
      </div>
    </div>
  );
}
