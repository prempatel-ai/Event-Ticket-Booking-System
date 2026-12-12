import { AVATAR_BTN_CLS, AVATAR_MENU_CLS } from '../lib/cx.js';
import { useMenu } from '../lib/useMenu.js';
import { Avatar } from './Avatar.jsx';

const ACCOUNT_PATHS = {
  profile: '<circle cx="12" cy="8" r="4"></circle><path d="M5 20a7 7 0 0 1 14 0"></path>',
  settings: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"></path><circle cx="12" cy="12" r="2.5"></circle>',
  theme: '<circle cx="12" cy="12" r="4"></circle><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"></path>',
  shortcuts: '<path d="M18 3a3 3 0 0 0-3 3v12a3 3 0 0 0 3 3 3 3 0 0 0 3-3 3 3 0 0 0-3-3H6a3 3 0 0 0-3 3 3 3 0 0 0 3 3 3 3 0 0 0 3-3V6a3 3 0 0 0-3-3 3 3 0 0 0-3 3 3 3 0 0 0 3 3h12a3 3 0 0 0 3-3 3 3 0 0 0-3-3z"></path>',
  help: '<circle cx="12" cy="12" r="9"></circle><path d="M12 16v-4M12 8h.01"></path>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"></path>',
};

/** 16px stroke icon for account menu items. */
export function AccountIcon({ name }) {
  return (
    <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: ACCOUNT_PATHS[name] || '' }} />
  );
}

/** Avatar trigger with accessible popover menu container. */
export function AvatarDropdown({ user = { name: 'Admin', initials: 'AD' }, count = 6, children }) {
  const { open, setOpen, wrapRef, btnRef } = useMenu(count);
  return (
    <div ref={wrapRef} className="relative inline-block">
      <button ref={btnRef} type="button" aria-label={user.name || 'Account menu'} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((v) => !v)} className={AVATAR_BTN_CLS}>
        <Avatar initials={user.initials || 'AD'} size={36} />
      </button>
      {open && (
        <div role="menu" tabIndex={-1} className={AVATAR_MENU_CLS} onClick={() => setOpen(false)} onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}>
          {children}
        </div>
      )}
    </div>
  );
}
