import { useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../../auth/AuthContext.js';
import { clearSession } from '../../auth/sessionStorage.js';
import { cx, layoutClass } from '../../lib/cx.js';
import { BrandLogo, Button } from '../../ui/index.js';
import { AccountMenu } from './AccountMenu.jsx';
import { NotificationDropdown } from './NotificationDropdown.jsx';

const ACCOUNT_ROUTES = {
  profile: '/admin/profile',
  settings: '/admin/settings',
  help: '/admin/help',
};

/**
 * Mobile 56px top bar with compact Logo, notifications button, and account menu.
 * @param {{ className?: string }} props
 */
export function MobileHeader({ className, crumb, onOpenShortcuts }) {
  const navigate = useNavigate();
  const auth = useContext(AuthContext);

  const handleAccount = (id) => {
    if (ACCOUNT_ROUTES[id]) navigate(ACCOUNT_ROUTES[id]);
    else if (id === 'shortcuts') onOpenShortcuts?.();
    else if (id === 'logout') {
      if (auth?.logout) auth.logout();
      else clearSession();
      navigate('/', { replace: true });
    }
  };

  return (
    <header
      className={cx(
        'h-mobile-header items-center justify-between pl-4 pr-2 bg-surface border-0 border-b border-solid border-line',
        layoutClass(className) || 'flex'
      )}
    >
      {crumb === 'New event' ? (
        <>
          <Button
            variant="plain"
            iconOnly
            icon="chevronLeft"
            iconSize={22}
            aria-label="Back to events"
            onClick={() => navigate('/admin/events')}
          />
          <b className="mr-auto text-17 font-semibold text-ink">New event</b>
        </>
      ) : (
        <>
          <BrandLogo size="sm" />
          <span className="flex items-center gap-1">
            <NotificationDropdown />
            <AccountMenu onSelect={handleAccount} />
          </span>
        </>
      )}
    </header>
  );
}
