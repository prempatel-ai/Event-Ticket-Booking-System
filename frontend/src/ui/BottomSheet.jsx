import { cx, layoutClass } from '../lib/cx.js';
import { Overlay } from './Overlay.jsx';

/**
 * Mobile bottom sheet overlay matching MFormEdit sheet tokens.
 * @param {{ open: boolean, onClose: () => void, titleId: string, dismissible?: boolean, initialFocusRef?: React.RefObject, className?: string }} props
 */
export function BottomSheet({ className, ...props }) {
  return (
    <Overlay
      scrimClassName="bg-ink/45"
      panelClassName={cx(
        'fixed left-0 right-0 top-[56px] bottom-0 bg-surface rounded-sheet overflow-auto',
        layoutClass(className)
      )}
      {...props}
    />
  );
}
