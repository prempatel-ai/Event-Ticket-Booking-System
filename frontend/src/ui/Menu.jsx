import { MENU_ITEM_CLS, MENU_POPOVER_CLS } from '../lib/cx.js';
import { useMenu } from '../lib/useMenu.js';
import { Button } from './Button.jsx';

function MenuList({ items, itemRefs, onMenuKeyDown, onClose }) {
  return (
    <div role="menu" className={MENU_POPOVER_CLS}>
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
            item.onSelect();
            onClose();
          }}
          className={MENU_ITEM_CLS}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}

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
        size="sm"
        iconOnly
        icon="more"
        iconSize={18}
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      />
      {open && (
        <MenuList
          items={items}
          itemRefs={itemRefs}
          onMenuKeyDown={onMenuKeyDown}
          onClose={() => setOpen(false)}
        />
      )}
    </div>
  );
}
