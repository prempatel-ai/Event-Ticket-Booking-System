import { forwardRef } from 'react';
import { NavLink } from 'react-router-dom';
import { cx, layoutClass } from '../lib/cx.js';
import { Badge } from './Badge.jsx';
import { Icon } from './Icon.jsx';

const BASE =
  'flex items-center gap-3 min-h-control px-3.5 rounded-10 no-underline text-15 box-border focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand focus-visible:outline-offset-2';

/**
 * Desktop sidebar navigation item wrapping React Router NavLink.
 * @param {{ to: string, icon: string, count?: number, end?: boolean, className?: string }} props
 */
export const NavItem = forwardRef(function NavItem(
  { to, icon, count, end, className, children, ...rest },
  ref
) {
  return (
    <NavLink
      ref={ref}
      to={to}
      end={end}
      className={({ isActive }) =>
        cx(
          BASE,
          isActive
            ? 'bg-surface shadow-nav border border-line font-bold text-ink'
            : 'font-medium text-ink-2',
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
          <span>{children}</span>
          {count !== undefined && (
            <Badge tone="ps" className="ml-auto">
              {count}
            </Badge>
          )}
        </>
      )}
    </NavLink>
  );
});
