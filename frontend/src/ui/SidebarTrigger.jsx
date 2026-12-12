import { useSidebar } from '../lib/sidebarContext.jsx';
import { Button } from './Button.jsx';

/** Toolbar button that toggles the collapsible desktop sidebar between expanded and icon modes. */
export function SidebarTrigger({ className }) {
  const { open, toggleSidebar } = useSidebar();
  return (
    <Button
      variant="ghost"
      size="sm"
      iconOnly
      icon={open ? 'chevronLeft' : 'chevronRight'}
      iconSize={18}
      aria-label="Toggle sidebar"
      aria-expanded={open}
      title={open ? 'Collapse sidebar (Ctrl+B)' : 'Expand sidebar (Ctrl+B)'}
      onClick={toggleSidebar}
      className={className}
    />
  );
}
