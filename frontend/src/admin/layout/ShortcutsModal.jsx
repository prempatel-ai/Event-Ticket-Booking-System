import { Button, Muted, Overlay } from '../../ui/index.js';

const SHORTCUT_GROUPS = [
  {
    title: 'Workspace & Layout',
    items: [
      { keys: ['Ctrl', 'B'], label: 'Toggle sidebar' },
      { keys: ['?'], label: 'Open keyboard shortcuts' },
      { keys: ['Esc'], label: 'Close modal or dropdown' },
    ],
  },
  {
    title: 'Menus & Navigation',
    items: [
      { keys: ['↑', '↓'], label: 'Move between menu items' },
      { keys: ['Enter'], label: 'Select item or submit ticket code' },
      { keys: ['Tab'], label: 'Move focus between controls' },
    ],
  },
];

/** Modern modal popup displaying keyboard shortcuts for EventHub Admin. */
export function ShortcutsModal({ open, onClose }) {
  return (
    <Overlay
      open={open}
      onClose={onClose}
      titleId="shortcuts-modal-title"
      scrimClassName="bg-ink/45 backdrop-blur-[2px] flex items-center justify-center p-4"
      panelClassName="w-full max-w-md bg-surface border border-solid border-line rounded-16 shadow-xl overflow-hidden"
    >
      <div className="flex items-center justify-between px-5 py-4 border-0 border-b border-solid border-line-soft">
        <div>
          <h2 id="shortcuts-modal-title" className="m-0 text-16 font-semibold text-ink">
            Keyboard shortcuts
          </h2>
          <Muted size={12} className="mt-0.5">
            Navigate and operate EventHub faster
          </Muted>
        </div>
        <Button
          variant="plain"
          iconOnly
          icon="close"
          iconSize={18}
          aria-label="Close shortcuts"
          onClick={onClose}
        />
      </div>

      <div className="p-5 flex flex-col gap-5 max-h-[70vh] overflow-y-auto">
        {SHORTCUT_GROUPS.map((group) => (
          <div key={group.title} className="flex flex-col gap-2">
            <div className="text-11 font-bold uppercase tracking-wider text-muted">
              {group.title}
            </div>
            <div className="rounded-12 border border-solid border-line-soft divide-y divide-line-soft bg-canvas-alt/40">
              {group.items.map((item) => (
                <div
                  key={item.label}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5"
                >
                  <span className="text-13 font-medium text-ink">{item.label}</span>
                  <div className="flex items-center gap-1 shrink-0">
                    {item.keys.map((k) => (
                      <kbd
                        key={k}
                        className="min-w-[26px] h-6 px-1.5 inline-flex items-center justify-center rounded-6 bg-surface border border-solid border-line text-11 font-semibold text-ink shadow-xs font-sans"
                      >
                        {k}
                      </kbd>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between px-5 py-3 bg-canvas-alt/60 border-0 border-t border-solid border-line-soft">
        <Muted size={12}>Press Esc to close</Muted>
        <Button variant="ghost" size="sm" onClick={onClose}>
          Done
        </Button>
      </div>
    </Overlay>
  );
}
