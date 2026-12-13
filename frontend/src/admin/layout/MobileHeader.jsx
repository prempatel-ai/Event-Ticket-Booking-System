import { cx, layoutClass } from '../../lib/cx.js';
import { Avatar, BrandLogo, Button } from '../../ui/index.js';
import { useNavigate } from 'react-router-dom';

/**
 * Mobile 56px top bar with compact Logo, notifications button, and 36px avatar.
 * @param {{ className?: string }} props
 */
export function MobileHeader({ className, crumb }) {
  const navigate = useNavigate();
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
            <Button variant="plain" iconOnly icon="bell" iconSize={22} aria-label="Notifications" />
            <Avatar initials="AD" size={36} className="mr-2" />
          </span>
        </>
      )}
    </header>
  );
}
