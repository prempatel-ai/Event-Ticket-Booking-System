import { forwardRef } from 'react';
import { NavLink } from 'react-router-dom';
import { cx, layoutClass } from '../lib/cx.js';
import { Icon } from './Icon.jsx';

const BASE =
  'flex flex-col items-center justify-center gap-1 min-h-control text-11 font-semibold no-underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand focus-visible:outline-offset-2';

/**
 * Mobile bottom tab-bar navigation item wrapping React Router NavLink.
 * @param {{ to: string, icon: string, end?: boolean, className?: string }} props
 */
export const TabItem = forwardRef(function TabItem(
  { to, icon, end, className, children, ...rest },
  ref
) {
  return (
    <NavLink
      ref={ref}
      to={to}
      end={end}
      className={({ isActive }) =>
        cx(BASE, isActive ? 'text-brand' : 'text-muted', layoutClass(className))
      }
      {...rest}
    >
      <Icon name={icon} size={22} />
      <span>{children}</span>
    </NavLink>
  );
});
