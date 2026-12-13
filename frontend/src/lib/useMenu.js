import { useEffect, useRef, useState } from 'react';

function moveFocus(itemRefs, itemCount, idx, key) {
  if (key === 'Home') return itemRefs.current[0]?.focus();
  if (key === 'End') return itemRefs.current[itemCount - 1]?.focus();
  if (key !== 'ArrowDown' && key !== 'ArrowUp') return undefined;
  const dir = key === 'ArrowDown' ? 1 : -1;
  return itemRefs.current[(idx + dir + itemCount) % itemCount]?.focus();
}

/**
 * Manage dropdown menu open state, outside click, Escape, and arrow-key focus.
 * @param {number} itemCount
 */
export function useMenu(itemCount) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);
  const menuRef = useRef(null);
  const btnRef = useRef(null);
  const itemRefs = useRef([]);

  useEffect(() => {
    if (!open) return undefined;
    itemRefs.current[0]?.focus();
    const onDown = (e) => {
      if (!wrapRef.current?.contains(e.target) && !menuRef.current?.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setOpen(false);
        btnRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const onMenuKeyDown = (idx, e) => {
    if (['Home', 'End', 'ArrowDown', 'ArrowUp'].includes(e.key)) {
      e.preventDefault();
      moveFocus(itemRefs, itemCount, idx, e.key);
    }
  };

  return { open, setOpen, wrapRef, menuRef, btnRef, itemRefs, onMenuKeyDown };
}
