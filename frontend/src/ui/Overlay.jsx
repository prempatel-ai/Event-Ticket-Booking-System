import { useRef } from 'react';
import { createPortal } from 'react-dom';
import { cx } from '../lib/cx.js';
import { useDialogEffects } from '../lib/focusTrap.js';

/**
 * Accessible portal overlay base providing focus trap, Escape/scrim close, and scroll lock.
 * @param {{ open: boolean, onClose: () => void, titleId: string, dismissible?: boolean, initialFocusRef?: React.RefObject, scrimClassName?: string, panelClassName?: string, children: React.ReactNode }} props
 */
export function Overlay({
  open,
  onClose,
  titleId,
  dismissible = true,
  initialFocusRef,
  scrimClassName,
  panelClassName,
  children,
}) {
  const panelRef = useRef(null);
  useDialogEffects(open, panelRef, initialFocusRef, onClose, dismissible);
  if (!open) return null;
  return createPortal(
    <div
      data-testid="overlay-scrim"
      role="presentation"
      onClick={(e) => dismissible && e.target === e.currentTarget && onClose?.()}
      className={cx('fixed inset-0 z-50', scrimClassName)}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={cx('outline-none', panelClassName)}
      >
        {children}
      </div>
    </div>,
    document.body
  );
}
