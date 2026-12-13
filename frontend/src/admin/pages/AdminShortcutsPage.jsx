import { useSidebar } from '../../lib/sidebarContext.jsx';
import { PageHeader } from '../../lib/topbarSlot.jsx';
import { Button, Card, Muted, SectionTitle } from '../../ui/index.js';

const SHORTCUT_GROUPS = [
  {
    title: 'Workspace',
    items: [
      { keys: ['Ctrl', 'B'], description: 'Collapse or expand the left navigation sidebar' },
      { keys: ['Esc'], description: 'Close open dropdowns, menus, or scan modals' },
      { keys: ['Enter'], description: 'Confirm highlighted menu item or submit ticket code' },
    ],
  },
  {
    title: 'Menus & Navigation',
    items: [
      { keys: ['↑', '↓'], description: 'Move between items inside dropdown menus' },
      { keys: ['Tab'], description: 'Move focus across filters, buttons, and table controls' },
    ],
  },
];

/** Keyboard shortcuts reference page for admin operators. */
export function AdminShortcutsPage() {
  const { toggleSidebar } = useSidebar();

  return (
    <div className="flex flex-col gap-6 max-w-3xl">
      <PageHeader
        title="Keyboard shortcuts"
        actions={
          <Button variant="outline" onClick={toggleSidebar}>
            Toggle sidebar (Ctrl+B)
          </Button>
        }
      />

      {SHORTCUT_GROUPS.map((group) => (
        <Card key={group.title} className="flex flex-col gap-3">
          <SectionTitle>{group.title}</SectionTitle>
          <div className="divide-y divide-line-soft">
            {group.items.map((item) => (
              <div
                key={item.description}
                className="py-3 flex items-center justify-between gap-4 flex-wrap"
              >
                <Muted size={14} className="text-ink-2">
                  {item.description}
                </Muted>
                <div className="flex items-center gap-1.5 shrink-0">
                  {item.keys.map((k) => (
                    <kbd
                      key={k}
                      className="px-2 py-1 text-12 font-semibold text-ink bg-canvas-alt border border-solid border-line rounded-6"
                    >
                      {k}
                    </kbd>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Card>
      ))}
    </div>
  );
}
