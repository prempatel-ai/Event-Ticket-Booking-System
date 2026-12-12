import { forwardRef } from 'react';
import { NavLink } from 'react-router-dom';
import { cx, layoutClass } from '../lib/cx.js';
import { useSidebar } from '../lib/sidebarContext.jsx';
import { Badge } from './Badge.jsx';
import { Icon } from './Icon.jsx';

const BASE =
  'flex items-center gap-3 min-h-control rounded-10 no-underline text-15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand focus-visible:outline-offset-2';
const ACTIVE = 'bg-surface shadow-nav border border-solid border-line font-bold text-ink';

/**
 * Desktop sidebar navigation item wrapping React Router NavLink, collapsing to icon mode.
 * @param {{ to: string, icon: string, count?: number, end?: boolean, className?: string }} props
 */
export const NavItem = forwardRef(function NavItem(
  { to, icon, count, end, className, children, ...rest },
  ref
) {
  const { open } = useSidebar();
  return (
    <NavLink
      ref={ref}
      to={to}
      end={end}
      title={!open && typeof children === 'string' ? children : undefined}
      className={({ isActive }) =>
        cx(
          BASE,
          open ? 'px-3.5' : 'w-control justify-center px-0',
          isActive ? ACTIVE : 'font-medium text-ink-2 hover:bg-canvas-alt',
          layoutClass(className)
        )
      }
      {...rest}
    >
      {({ isActive }) => (
        <>
          <Icon
            name={icon}
            size={20}
            className={cx('flex-none', isActive ? 'text-brand' : 'text-subtle')}
          />
          <span className={open ? undefined : 'sr-only'}>{children}</span>
          {open && count !== undefined && (
            <Badge tone="neutral" className="ml-auto">
              {count}
            </Badge>
          )}
        </>
      )}
    </NavLink>
  );
});
