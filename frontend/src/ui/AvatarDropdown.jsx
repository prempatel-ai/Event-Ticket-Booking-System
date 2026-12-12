import { AVATAR_BTN_CLS, AVATAR_MENU_CLS } from '../lib/cx.js';
import { useMenu } from '../lib/useMenu.js';
import { Avatar } from './Avatar.jsx';

/** Avatar trigger with accessible popover menu container. */
export function AvatarDropdown({ user = { name: 'Admin', initials: 'AD' }, count = 6, children }) {
  const { open, setOpen, wrapRef, btnRef } = useMenu(count);
  return (
    <div ref={wrapRef} className="relative inline-block">
      <button
        ref={btnRef}
        type="button"
        aria-label={user.name || 'Account menu'}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={AVATAR_BTN_CLS}
      >
        <Avatar initials={user.initials || 'AD'} size={36} />
      </button>
      {open && (
        <div
          role="menu"
          tabIndex={-1}
          className={AVATAR_MENU_CLS}
          onClick={() => setOpen(false)}
          onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}
        >
          {children}
        </div>
      )}
    </div>
  );
}
