import { useState } from 'react';
import { avatarItemClasses } from '../../lib/cx.js';
import { AccountIcon, AvatarDropdown } from '../../ui/index.js';

const ITEMS = [
  { id: 'profile', label: 'Profile', icon: 'profile' },
  { id: 'settings', label: 'Settings', icon: 'settings' },
  { id: 'sep-1', isSeparator: true },
  { id: 'shortcuts', label: 'Keyboard shortcuts', icon: 'shortcuts', shortcut: 'Ctrl+B' },
  { id: 'help', label: 'Help center', icon: 'help' },
  { id: 'sep-2', isSeparator: true },
  { id: 'logout', label: 'Log out', icon: 'logout', danger: true },
];

function AccountRow({ it, active, onHover, onPick }) {
  if (it.isSeparator) return <div className="my-1.5 h-px bg-line-soft mx-2" />;
  return (
    <div
      role="menuitem"
      tabIndex={0}
      onMouseEnter={() => onHover(it.id)}
      onClick={(e) => onPick(it, e)}
      onKeyDown={(e) => e.key === 'Enter' && onPick(it, e)}
      className={avatarItemClasses(it.danger, active)}
    >
      <span className="flex items-center gap-2.5">
        <AccountIcon name={it.icon} />
        <span>{it.label}</span>
      </span>
      {it.shortcut && <span className="text-11 text-subtle">{it.shortcut}</span>}
    </div>
  );
}

/** Account avatar menu with Profile, Settings, Keyboard shortcuts, Help center, and Log out. */
export function AccountMenu({ onSelect }) {
  const [hov, setHov] = useState('profile');
  const handlePick = (it) => {
    onSelect?.(it.id);
  };
  return (
    <AvatarDropdown count={ITEMS.length}>
      {ITEMS.map((it) => (
        <AccountRow
          key={it.id}
          it={it}
          active={hov === it.id}
          onHover={setHov}
          onPick={handlePick}
        />
      ))}
    </AvatarDropdown>
  );
}
