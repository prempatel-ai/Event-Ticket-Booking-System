import { cx } from '../lib/cx.js';
import { Button } from './Button.jsx';

/**
 * Inline error banner with optional retry button.
 * @param {{ message: string, onRetry?: () => void, retryLabel?: string, className?: string }} props
 */
export function ErrorBanner({ message, onRetry, retryLabel = 'Try again', className }) {
  return (
    <div
      role="alert"
      className={cx(
        'flex items-center justify-between gap-3 p-4 rounded-10 bg-danger-soft border border-solid border-danger-line text-danger-ink text-14 font-medium',
        className
      )}
    >
      <span>{message}</span>
      {onRetry && (
        <Button variant="ghost" onClick={onRetry} className="min-h-[36px] px-3.5">
          {retryLabel}
        </Button>
      )}
    </div>
  );
}
