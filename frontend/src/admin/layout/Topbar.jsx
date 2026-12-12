import { cx, layoutClass } from '../../lib/cx.js';
import { Avatar, LiveDot } from '../../ui/index.js';

/**
 * Desktop 64px topbar showing route breadcrumb, mock-mode indicator, and admin avatar.
 * @param {{ crumb: string, className?: string }} props
 */
export function Topbar({ crumb, className }) {
  const isMock = import.meta.env.VITE_API_MODE === 'mock';
  return (
    <header
      className={cx(
        'h-topbar items-center justify-between px-8 border-0 border-b border-solid border-line bg-surface box-border',
        layoutClass(className) || 'flex'
      )}
    >
      <div className="text-muted text-14">
        <b className="text-ink">EventHub</b> › {crumb}
      </div>
      <div className="flex items-center gap-4 text-muted text-14">
        {isMock && (
          <span>
            <LiveDot /> Sample data
          </span>
        )}
        <Avatar initials="AD" size={40} />
      </div>
    </header>
  );
}
