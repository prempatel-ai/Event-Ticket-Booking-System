import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../auth/useAuth.js';
import { initials } from '../../lib/format.js';
import { useMenu } from '../../lib/useMenu.js';
import { Avatar, Button, Icon } from '../../ui/index.js';
import { useWishlist } from '../model/useWishlist.js';

const PROTECTED_PREFIXES = ['/bookings', '/checkout', '/admin', '/wishlist', '/profile'];

function AccountPopover({ user, items, itemRefs, onMenuKeyDown, onSelect }) {
  return (
    <div role="menu" className="absolute right-0 mt-2 w-[260px] bg-surface border border-solid border-line rounded-12 shadow-seg p-1.5 z-40">
      <div className="px-3 py-2 border-b border-line mb-1">
        <div className="text-14 font-semibold text-ink truncate">{user.name}</div>
        <div className="text-12 text-muted truncate">{user.email}</div>
      </div>
      {items.map((item, idx) => (
        <div key={item.id} className={item.divider ? 'border-t border-line mt-1 pt-1' : ''}>
          <Button
            ref={(el) => { itemRefs.current[idx] = el; }}
            variant="plain"
            role="menuitem"
            onKeyDown={(e) => onMenuKeyDown(idx, e)}
            onClick={() => onSelect(item)}
            className="w-full justify-between px-3 py-2 text-14 font-medium text-ink hover:bg-canvas-alt rounded-8"
          >
            <span>{item.label}</span>
            {item.icon && <Icon name={item.icon} size={16} className="text-muted" />}
          </Button>
        </div>
      ))}
    </div>
  );
}

/** Header account controls: Log in / Sign up when anonymous, user popover when signed in. */
export function AccountMenu() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { count: wishlistCount } = useWishlist();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const items = [
    { id: 'profile', label: 'Profile', icon: 'user', onSelect: () => navigate('/profile') },
    { id: 'wishlist', label: wishlistCount > 0 ? `Wishlist (${wishlistCount})` : 'Wishlist', icon: 'heart', onSelect: () => navigate('/wishlist') },
    { id: 'bookings', label: 'My bookings', onSelect: () => navigate('/bookings') },
    ...(isAdmin ? [{ id: 'admin', label: 'Admin panel', onSelect: () => navigate('/admin') }] : []),
    { id: 'logout', label: 'Log out', icon: 'logOut', divider: true, onSelect: () => {
      logout();
      if (PROTECTED_PREFIXES.some((p) => pathname.startsWith(p))) navigate('/', { replace: true });
    } },
  ];
  const { open, setOpen, wrapRef, btnRef, itemRefs, onMenuKeyDown } = useMenu(items.length);

  if (!isAuthenticated) {
    return (
      <div className="flex items-center gap-2 shrink-0">
        <Button variant="ghost" size="sm" onClick={() => navigate('/login')}>Log in</Button>
        <Button variant="primary" size="sm" className="hidden md:inline-flex" onClick={() => navigate('/register')}>Sign up</Button>
      </div>
    );
  }

  return (
    <div ref={wrapRef} className="relative shrink-0">
      <Button ref={btnRef} variant="plain" aria-label="Account menu" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((v) => !v)} className="p-0 rounded-full">
        <Avatar initials={initials(user.name || user.email)} size="sm" />
      </Button>
      {open && (
        <AccountPopover user={user} items={items} itemRefs={itemRefs} onMenuKeyDown={onMenuKeyDown} onSelect={(item) => { item.onSelect(); setOpen(false); btnRef.current?.focus(); }} />
      )}
    </div>
  );
}
