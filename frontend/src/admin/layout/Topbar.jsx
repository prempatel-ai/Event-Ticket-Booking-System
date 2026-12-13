import { useContext, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../../auth/AuthContext.js';
import { clearSession } from '../../auth/sessionStorage.js';
import { cx, layoutClass } from '../../lib/cx.js';
import { useSidebar } from '../../lib/sidebarContext.jsx';
import { useMediaQuery } from '../../lib/useMediaQuery.js';
import { Input, SidebarTrigger } from '../../ui/index.js';
import { AccountMenu } from './AccountMenu.jsx';
import { NotificationDropdown } from './NotificationDropdown.jsx';

const ACCOUNT_ROUTES = { profile: '/admin', settings: '/admin/events', help: '/admin/activity' };

function TopbarSearch({ onSubmitQuery }) {
  const [query, setQuery] = useState('');
  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmitQuery(query.trim());
  };
  return (
    <form onSubmit={handleSubmit} className="w-44 xl:w-72 shrink">
      <Input
        leadingIcon="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search events, codes, venues..."
        aria-label="Search events"
      />
    </form>
  );
}

function TopbarTitle({ crumb, isDesktop }) {
  if (!crumb) return null;
  const cls = 'm-0 font-semibold text-18 tracking-tight-04 text-ink truncate';
  return (
    <>
      <span className="h-5 w-px bg-line shrink-0" aria-hidden="true" />
      {isDesktop ? (
        <h1 className={cls}>{crumb}</h1>
      ) : (
        <span className={cls} aria-hidden="true">
          {crumb}
        </span>
      )}
    </>
  );
}

/**
 * Desktop 64px topbar with sidebar trigger, page title, search, page actions slot, and account menu.
 * @param {{ className?: string, crumb?: string, actionsRef?: React.Ref<HTMLDivElement> }} props
 */
export function Topbar({ className, crumb, actionsRef }) {
  const navigate = useNavigate();
  const auth = useContext(AuthContext);
  const isDesktop = useMediaQuery('(min-width: 768px)');
  const { toggleSidebar } = useSidebar();
  const handleSearch = (q) =>
    navigate(q ? `/admin/events?search=${encodeURIComponent(q)}` : '/admin/events');
  const handleAccount = (id) => {
    if (ACCOUNT_ROUTES[id]) navigate(ACCOUNT_ROUTES[id]);
    else if (id === 'shortcuts') toggleSidebar();
    else if (id === 'logout') {
      if (auth?.logout) auth.logout();
      else clearSession();
      navigate('/', { replace: true });
    }
  };
  return (
    <header
      className={cx(
        'h-topbar items-center justify-between gap-4 px-8 border-0 border-b border-solid border-line bg-surface',
        layoutClass(className) || 'flex'
      )}
    >
      <div className="flex items-center gap-3 min-w-0">
        <SidebarTrigger />
        <TopbarTitle crumb={crumb} isDesktop={isDesktop} />
      </div>
      <div className="flex items-center gap-3">
        <TopbarSearch onSubmitQuery={handleSearch} />
        <div ref={actionsRef} className="flex items-center gap-2.5 empty:hidden shrink-0" />
        <NotificationDropdown />
        <AccountMenu onSelect={handleAccount} />
      </div>
    </header>
  );
}
