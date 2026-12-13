import { useState } from 'react';
import { createPortal } from 'react-dom';
import { MENU_ITEM_CLS, MENU_POPOVER_CLS } from '../lib/cx.js';
import { useMenu } from '../lib/useMenu.js';
import { Button } from './Button.jsx';

function MenuList({ items, itemRefs, menuRef, pos, onMenuKeyDown, onClose }) {
  return createPortal(
    <div ref={menuRef} role="menu" style={pos} className={MENU_POPOVER_CLS}>
      {items.map((item, idx) => (
        <button
          key={item.id}
          ref={(el) => { itemRefs.current[idx] = el; }}
          type="button"
          role="menuitem"
          onKeyDown={(e) => onMenuKeyDown(idx, e)}
          onClick={() => { item.onSelect(); onClose(); }}
          className={MENU_ITEM_CLS}
        >
          {item.label}
        </button>
      ))}
    </div>,
    document.body
  );
}

/**
 * Accessible row-action popover menu with portal positioning so table overflow never clips it.
 * @param {{ label: string, items: { id: string, label: string, onSelect: () => void }[] }} props
 */
export function Menu({ label, items }) {
  const { open, setOpen, wrapRef, menuRef, btnRef, itemRefs, onMenuKeyDown } = useMenu(items.length);
  const [pos, setPos] = useState({ position: 'fixed', top: 0, right: 0, marginTop: 0 });
  const toggle = () => {
    if (!open && btnRef.current) {
      const r = btnRef.current.getBoundingClientRect();
      const flipUp = window.innerHeight - r.bottom < 160;
      setPos({ position: 'fixed', top: flipUp ? Math.max(8, r.top - 130) : r.bottom + 4, right: Math.max(8, window.innerWidth - r.right), marginTop: 0 });
    }
    setOpen((v) => !v);
  };
  return (
    <div ref={wrapRef} className="relative inline-block">
      <Button ref={btnRef} variant="ghost" size="sm" iconOnly icon="more" iconSize={18} aria-label={label} aria-haspopup="menu" aria-expanded={open} onClick={toggle} />
      {open && <MenuList items={items} itemRefs={itemRefs} menuRef={menuRef} pos={pos} onMenuKeyDown={onMenuKeyDown} onClose={() => setOpen(false)} />}
    </div>
  );
}
