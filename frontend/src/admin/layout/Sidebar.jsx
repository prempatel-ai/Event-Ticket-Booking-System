import { cx, layoutClass } from '../../lib/cx.js';
import { Card, LiveDot, Logo, Muted, NavItem } from '../../ui/index.js';
import { ADMIN_NAV } from '../adminNav.js';

/**
 * Desktop admin sidebar with Logo, workspace card, navigation, and footer links.
 * @param {{ navCounts?: Record<string, number>, className?: string }} props
 */
export function Sidebar({ navCounts, className }) {
  return (
    <aside
      className={cx(
        'w-sidebar flex-none bg-surface border-0 border-r border-solid border-line py-6 px-5 box-border flex-col gap-5',
        layoutClass(className) || 'flex'
      )}
    >
      <Logo size={40} />
      <Card padding="md">
        <div className="font-semibold text-14 text-ink">
          <LiveDot /> Event operations
        </div>
        <Muted className="mt-1.5">Administrator</Muted>
      </Card>
      <nav aria-label="Admin navigation" className="flex flex-col gap-1">
        {ADMIN_NAV.map((item) => (
          <NavItem
            key={item.id}
            to={item.path}
            end={item.path === '/admin'}
            icon={item.icon}
            count={navCounts?.[item.id]}
          >
            {item.label}
          </NavItem>
        ))}
      </nav>
      <Muted className="mt-auto leading-[2.2]">
        Workspace settings
        <br />
        Help and shortcuts
      </Muted>
    </aside>
  );
}
