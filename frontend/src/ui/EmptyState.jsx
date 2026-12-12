import { cx } from '../lib/cx.js';
import { Muted } from './Muted.jsx';
import { TextLink } from './TextLink.jsx';

/**
 * Plain empty-state message with optional action link or button.
 * @param {{ message: string, actionLabel?: string, onAction?: () => void, to?: string, className?: string }} props
 */
export function EmptyState({ message, actionLabel, onAction, to, className }) {
  return (
    <div className={cx('py-8 px-4 text-center flex flex-col items-center gap-2', className)}>
      <Muted>{message}</Muted>
      {actionLabel && to && (
        <TextLink to={to} className="text-14">
          {actionLabel}
        </TextLink>
      )}
      {actionLabel && onAction && !to && (
        <button
          type="button"
          onClick={onAction}
          className="bg-transparent border-0 p-0 text-brand-ink font-bold text-14 cursor-pointer"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
