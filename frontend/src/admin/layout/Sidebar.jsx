import { Link } from 'react-router-dom';
import { cx, layoutClass } from '../../lib/cx.js';
import { useSidebar } from '../../lib/sidebarContext.jsx';
import {
  BrandLogo,
  Card,
  Muted,
  NavItem,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarRail,
} from '../../ui/index.js';
import { ADMIN_NAV } from '../adminNav.js';

function SidebarBrand({ open }) {
  return (
    <SidebarHeader className={open ? undefined : 'items-center'}>
      <BrandLogo size={open ? 'md' : 'sm'} showWordmark={open} />
      {open && (
        <Card padding="md">
          <div className="font-semibold text-14 text-ink">Event operations</div>
          <Muted className="mt-1.5">Administrator</Muted>
        </Card>
      )}
    </SidebarHeader>
  );
}

function SidebarNavGroup({ open, navCounts }) {
  return (
    <SidebarContent className={open ? undefined : 'items-center'}>
      <SidebarGroup className={open ? undefined : 'items-center'}>
        <SidebarGroupLabel>Operations</SidebarGroupLabel>
        <SidebarMenu>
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
        </SidebarMenu>
      </SidebarGroup>
    </SidebarContent>
  );
}

/**
 * Composable desktop admin sidebar collapsing cleanly to icon-only mode.
 * @param {{ navCounts?: Record<string, number>, className?: string }} props
 */
export function Sidebar({ navCounts, className }) {
  const { open, state } = useSidebar();
  return (
    <aside
      data-state={state}
      className={cx(
        'relative h-screen sticky top-0 flex-none bg-surface border-0 border-r border-solid border-line box-border flex-col gap-5 transition-[width] duration-200',
        open ? 'w-sidebar py-6 px-5' : 'w-[68px] py-6 px-3 items-center',
        layoutClass(className) || 'flex'
      )}
    >
      <SidebarBrand open={open} />
      <SidebarNavGroup open={open} navCounts={navCounts} />
      {open && (
        <SidebarFooter>
          <div className="flex flex-col gap-1.5 text-13">
            <Link to="/admin/settings" className="text-muted hover:text-ink no-underline">
              Workspace settings
            </Link>
            <Link to="/admin/help" className="text-muted hover:text-ink no-underline">
              Help and shortcuts
            </Link>
          </div>
        </SidebarFooter>
      )}
      <SidebarRail />
    </aside>
  );
}
