import { cx, layoutClass } from '../../lib/cx.js';
import { TabItem } from '../../ui/index.js';
import { ADMIN_NAV } from '../adminNav.js';

/**
 * Mobile fixed 68px bottom tab bar rendering the four primary admin navigation tabs.
 * @param {{ className?: string }} props
 */
export function MobileTabBar({ className }) {
  return (
    <nav
      aria-label="Primary"
      className={cx(
        'fixed left-0 right-0 bottom-0 h-tabbar bg-surface border-0 border-t border-solid border-line grid-cols-4 box-border',
        layoutClass(className) || 'grid'
      )}
    >
      {ADMIN_NAV.map((item) => (
        <TabItem key={item.id} to={item.path} end={item.path === '/admin'} icon={item.icon}>
          {item.mobileLabel}
        </TabItem>
      ))}
    </nav>
  );
}
