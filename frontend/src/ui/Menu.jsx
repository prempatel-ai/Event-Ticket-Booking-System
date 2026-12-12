import { useMenu } from '../lib/useMenu.js';
import { Button } from './Button.jsx';
import { Icon } from './Icon.jsx';

const MENU_CLS =
  'absolute right-0 mt-1 w-44 bg-surface border border-solid border-line rounded-10 shadow-hairline py-1 z-30';
const ITEM_CLS =
  'w-full text-left bg-transparent border-0 px-3.5 py-2 text-14 text-ink hover:bg-canvas-alt cursor-pointer';

/**
 * Accessible row-action popover menu with keyboard navigation and focus return.
 * @param {{ label: string, items: { id: string, label: string, onSelect: () => void }[] }} props
 */
export function Menu({ label, items }) {
  const { open, setOpen, wrapRef, btnRef, itemRefs, onMenuKeyDown } = useMenu(items.length);
  return (
    <div ref={wrapRef} className="relative inline-block">
      <Button
        ref={btnRef}
        variant="ghost"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="min-h-[36px] w-[36px] px-0"
      >
        <Icon name="more" size={18} />
      </Button>
      {open && (
        <div role="menu" className={MENU_CLS}>
          {items.map((item, idx) => (
            <button
              key={item.id}
              ref={(el) => {
                itemRefs.current[idx] = el;
              }}
              type="button"
              role="menuitem"
              onKeyDown={(e) => onMenuKeyDown(idx, e)}
              onClick={() => {
                setOpen(false);
                item.onSelect();
              }}
              className={ITEM_CLS}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
