import { cx, SIDEBAR_RAIL_CLS } from '../lib/cx.js';
import { useSidebar } from '../lib/sidebarContext.jsx';

const box = (base) =>
  function Region({ className, children }) {
    return <div className={cx(base, className)}>{children}</div>;
  };

/** Composable sidebar structural primitives matching shadcn Sidebar anatomy. */
export const SidebarHeader = box('flex flex-col gap-3');
export const SidebarContent = box('flex-1 flex flex-col gap-4 overflow-y-auto');
export const SidebarFooter = box('mt-auto flex flex-col gap-2');
export const SidebarGroup = box('flex flex-col gap-1');

export function SidebarGroupLabel({ className, children }) {
  const { open } = useSidebar();
  if (!open) return null;
  return (
    <div
      className={cx(
        'px-3 py-1 text-11 font-semibold uppercase tracking-wide-06 text-subtle',
        className
      )}
    >
      {children}
    </div>
  );
}

export function SidebarMenu({ label = 'Admin navigation', className, children }) {
  return (
    <nav aria-label={label} className={cx('flex flex-col gap-1', className)}>
      {children}
    </nav>
  );
}

export function SidebarRail({ className }) {
  const { toggleSidebar, open } = useSidebar();
  return (
    <button
      type="button"
      aria-label="Toggle sidebar rail"
      title={open ? 'Collapse sidebar (Ctrl+B)' : 'Expand sidebar (Ctrl+B)'}
      onClick={toggleSidebar}
      className={cx(SIDEBAR_RAIL_CLS, className)}
    />
  );
}

export const SidebarParts = {
  SidebarHeader,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarRail,
};
