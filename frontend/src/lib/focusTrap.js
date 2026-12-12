import { useEffect } from 'react';

const FOCUSABLE =
  'a[href],button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),[tabindex]:not([tabindex="-1"])';

/** Returns all focusable descendants inside `container`. */
export function getFocusable(container) {
  if (!container) return [];
  return Array.from(container.querySelectorAll(FOCUSABLE));
}

/** Handles Tab / Shift+Tab cycling within `container`. */
export function trapTabKey(event, container) {
  if (event.key !== 'Tab') return;
  const items = getFocusable(container);
  if (!items.length) return event.preventDefault();
  const first = items[0];
  const last = items[items.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

/** Hook managing modal/drawer focus trap, initial focus, Escape close, scroll lock, and restoration. */
export function useDialogEffects(open, panelRef, initialFocusRef, onClose, dismissible) {
  useEffect(() => {
    if (!open) return undefined;
    const prevFocus = document.activeElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const target =
      initialFocusRef?.current ?? getFocusable(panelRef.current)[0] ?? panelRef.current;
    target?.focus?.();
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && dismissible) onClose?.();
      else trapTabKey(e, panelRef.current);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
      prevFocus?.focus?.();
    };
  }, [open, panelRef, initialFocusRef, onClose, dismissible]);
}

/** Computes next segmented-radio index for Arrow/Home/End navigation. */
export function nextRadioIndex(key, index, count) {
  if (key === 'ArrowRight' || key === 'ArrowDown') return (index + 1) % count;
  if (key === 'ArrowLeft' || key === 'ArrowUp') return (index - 1 + count) % count;
  if (key === 'Home') return 0;
  if (key === 'End') return count - 1;
  return -1;
}
