import { useEffect, useState } from 'react';
import { SidebarProvider } from '../../lib/sidebarContext.jsx';
import { TopbarActionsContext } from '../../lib/topbarSlot.jsx';
import { MobileHeader } from './MobileHeader.jsx';
import { MobileTabBar } from './MobileTabBar.jsx';
import { ShortcutsModal } from './ShortcutsModal.jsx';
import { Sidebar } from './Sidebar.jsx';
import { Topbar } from './Topbar.jsx';

/**
 * Responsive admin shell with collapsible desktop sidebar/topbar and mobile header/tabbar.
 * @param {{ crumb: string, navCounts?: Record<string, number>, children: React.ReactNode }} props
 */
export function AdminLayout({ crumb, navCounts, children }) {
  const [actionsEl, setActionsEl] = useState(null);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable) return;
      if (e.key === '?') {
        e.preventDefault();
        setShortcutsOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <SidebarProvider defaultOpen>
      <TopbarActionsContext.Provider value={actionsEl}>
        <div className="md:flex min-h-screen w-full bg-canvas">
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 bg-surface text-ink px-3 py-2 rounded-8 border border-solid border-line"
          >
            Skip to content
          </a>
          <Sidebar
            className="hidden md:flex"
            navCounts={navCounts}
            onOpenShortcuts={() => setShortcutsOpen(true)}
          />
          <div className="flex-1 min-w-0">
            <Topbar
              className="hidden md:flex"
              crumb={crumb}
              actionsRef={setActionsEl}
              onOpenShortcuts={() => setShortcutsOpen(true)}
            />
            <MobileHeader
              className="flex md:hidden"
              crumb={crumb}
              onOpenShortcuts={() => setShortcutsOpen(true)}
            />
            <main
              id="main-content"
              className="px-4 pt-5 pb-24 md:px-8 md:py-6 flex flex-col gap-4 md:gap-6"
            >
              {children}
            </main>
          </div>
          <MobileTabBar className="grid md:hidden" />
          <ShortcutsModal open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
        </div>
      </TopbarActionsContext.Provider>
    </SidebarProvider>
  );
}
