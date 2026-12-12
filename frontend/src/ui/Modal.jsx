import { cx, layoutClass } from '../lib/cx.js';
import { Overlay } from './Overlay.jsx';

/**
 * Centered dialog overlay matching CheckinValid modal tokens.
 * @param {{ open: boolean, onClose: () => void, titleId: string, dismissible?: boolean, initialFocusRef?: React.RefObject, className?: string }} props
 */
export function Modal({ className, ...props }) {
  return (
    <Overlay
      scrimClassName="bg-ink/55 flex justify-center items-start pt-[150px]"
      panelClassName={cx(
        'w-modal max-w-[calc(100vw-32px)] bg-surface rounded-16 overflow-hidden shadow-modal',
        layoutClass(className)
      )}
      {...props}
    />
  );
}
