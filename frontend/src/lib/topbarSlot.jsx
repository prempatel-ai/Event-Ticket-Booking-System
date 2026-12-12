import { createContext, useContext } from 'react';
import { createPortal } from 'react-dom';
import { useMediaQuery } from './useMediaQuery.js';

export const TopbarActionsContext = createContext(null);

/**
 * Renders page title + actions inside the desktop Topbar when inside AdminLayout,
 * or as a compact inline bar on mobile and in standalone component tests.
 * @param {{ title: string, actions?: React.ReactNode }} props
 */
export function PageHeader({ title, actions }) {
  const isDesktop = useMediaQuery('(min-width: 768px)');
  const slotEl = useContext(TopbarActionsContext);

  if (isDesktop && slotEl) {
    return actions ? createPortal(actions, slotEl) : null;
  }

  return (
    <div className="flex justify-between items-center gap-4">
      <h1 className="m-0 font-semibold text-22 md:text-24 tracking-tight-04 text-ink">{title}</h1>
      {actions && <div className="flex items-center gap-2.5 shrink-0">{actions}</div>}
    </div>
  );
}
