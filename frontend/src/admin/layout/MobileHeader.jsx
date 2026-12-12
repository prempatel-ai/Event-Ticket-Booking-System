import { cx, layoutClass } from '../../lib/cx.js';
import { Avatar, Button, Logo } from '../../ui/index.js';

/**
 * Mobile 56px top bar with compact Logo, notifications button, and 36px avatar.
 * @param {{ className?: string }} props
 */
export function MobileHeader({ className }) {
  return (
    <header
      className={cx(
        'h-mobile-header items-center justify-between pl-4 pr-2 bg-surface border-0 border-b border-solid border-line box-border',
        layoutClass(className) || 'flex'
      )}
    >
      <Logo size={32} />
      <span className="flex items-center gap-1">
        <Button variant="plain" iconOnly icon="bell" iconSize={22} aria-label="Notifications" />
        <Avatar initials="AD" size={36} className="mr-2" />
      </span>
    </header>
  );
}
