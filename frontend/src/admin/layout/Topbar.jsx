import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { cx, layoutClass } from '../../lib/cx.js';
import { useSidebar } from '../../lib/sidebarContext.jsx';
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
    <form onSubmit={handleSubmit} className="w-full max-w-sm">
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

/**
 * Desktop 64px topbar with sidebar trigger, search bar, notifications, and account menu.
 * @param {{ className?: string }} props
 */
export function Topbar({ className }) {
  const navigate = useNavigate();
  const { toggleSidebar } = useSidebar();
  const handleSearch = (q) =>
    navigate(q ? `/admin/events?search=${encodeURIComponent(q)}` : '/admin/events');
  const handleAccount = (id) => {
    if (ACCOUNT_ROUTES[id]) navigate(ACCOUNT_ROUTES[id]);
    else if (id === 'shortcuts') toggleSidebar();
  };
  return (
    <header
      className={cx(
        'h-topbar items-center justify-between gap-4 px-8 border-0 border-b border-solid border-line bg-surface',
        layoutClass(className) || 'flex'
      )}
    >
      <div className="flex items-center gap-3 flex-1 min-w-0">
        <SidebarTrigger />
        <TopbarSearch onSubmitQuery={handleSearch} />
      </div>
      <div className="flex items-center gap-3">
        <NotificationDropdown />
        <AccountMenu onSelect={handleAccount} />
      </div>
    </header>
  );
}
