import { createContext, useCallback, useContext, useEffect, useState } from 'react';

const NOOP = () => {};
const FALLBACK = { open: true, setOpen: NOOP, toggleSidebar: NOOP, state: 'expanded' };
const SidebarContext = createContext(FALLBACK);

/** Provide collapsible sidebar state and Cmd/Ctrl+B keyboard shortcut. */
export function SidebarProvider({ defaultOpen = true, open: controlled, onOpenChange, children }) {
  const [internal, setInternal] = useState(defaultOpen);
  const open = controlled !== undefined ? controlled : internal;
  const setOpen = useCallback(
    (next) => {
      const value = typeof next === 'function' ? next(open) : next;
      if (onOpenChange) onOpenChange(value);
      else setInternal(value);
    },
    [open, onOpenChange]
  );
  const toggleSidebar = useCallback(() => setOpen((v) => !v), [setOpen]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'b' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        toggleSidebar();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [toggleSidebar]);

  const state = open ? 'expanded' : 'collapsed';
  return (
    <SidebarContext.Provider value={{ open, setOpen, toggleSidebar, state }}>
      {children}
    </SidebarContext.Provider>
  );
}

/** Read current sidebar open/collapsed state and toggle helper. */
export function useSidebar() {
  return useContext(SidebarContext);
}
