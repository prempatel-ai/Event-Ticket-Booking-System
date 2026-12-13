import { useEffect, useRef, useState } from 'react';

/**
 * Manage dropdown menu open state, outside click, Escape, and arrow-key focus.
 * @param {number} itemCount
 */
export function useMenu(itemCount) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);
  const btnRef = useRef(null);
  const itemRefs = useRef([]);

  useEffect(() => {
    if (!open) return undefined;
    itemRefs.current[0]?.focus();
    const onDown = (e) => !wrapRef.current?.contains(e.target) && setOpen(false);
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
    if (e.key === 'Home') {
      e.preventDefault();
      itemRefs.current[0]?.focus();
      return;
    }
    if (e.key === 'End') {
      e.preventDefault();
      itemRefs.current[itemCount - 1]?.focus();
      return;
    }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    const dir = e.key === 'ArrowDown' ? 1 : -1;
    itemRefs.current[(idx + dir + itemCount) % itemCount]?.focus();
  };

  return { open, setOpen, wrapRef, btnRef, itemRefs, onMenuKeyDown };
}
