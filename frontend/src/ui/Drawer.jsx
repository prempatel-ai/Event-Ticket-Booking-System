import { cx, layoutClass } from '../lib/cx.js';
import { Overlay } from './Overlay.jsx';

/**
 * Right-side slide-over drawer overlay matching desktop Edit drawer tokens.
 * @param {{ open: boolean, onClose: () => void, titleId: string, dismissible?: boolean, initialFocusRef?: React.RefObject, className?: string }} props
 */
export function Drawer({ className, ...props }) {
  return (
    <Overlay
      scrimClassName="bg-ink/40"
      panelClassName={cx(
        'fixed top-0 right-0 bottom-0 w-drawer max-w-full bg-surface shadow-drawer flex flex-col',
        layoutClass(className)
      )}
      {...props}
    />
  );
}
