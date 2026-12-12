import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { cx, layoutClass } from '../../lib/cx.js';
import { Avatar, Button, Input, SidebarTrigger } from '../../ui/index.js';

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
 * Desktop 64px topbar with sidebar trigger, global search bar, notifications button, and avatar.
 * @param {{ className?: string }} props
 */
export function Topbar({ className }) {
  const navigate = useNavigate();
  const handleSearch = (q) =>
    navigate(q ? `/admin/events?search=${encodeURIComponent(q)}` : '/admin/events');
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
        <div className="relative">
          <Button
            variant="ghost"
            size="sm"
            iconOnly
            icon="bell"
            iconSize={18}
            aria-label="Notifications"
            onClick={() => navigate('/admin/activity')}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-brand"
          />
        </div>
        <Avatar initials="AD" size={36} />
      </div>
    </header>
  );
}
