import { createContext, useCallback, useContext, useState } from 'react';
import { useToastTimer } from '../lib/useToastTimer.js';
import { Icon } from './Icon.jsx';

const ToastContext = createContext({ showToast: () => {}, dismissToast: () => {} });

const TONE_CLS = {
  message: 'bg-surface text-ink border border-solid border-line',
  success: 'bg-brand text-surface border border-solid border-brand-ink',
  warning: 'bg-warn-soft text-warn-ink border border-solid border-warn',
  error: 'bg-danger text-surface border border-solid border-danger',
};

/**
 * Stacked bottom-right toast matching Vercel/Geist style.
 * @param {{ message: string, type?: 'message'|'success'|'warning'|'error', actionLabel?: string, onAction?: () => void, onDismiss?: () => void, onPause?: () => void, onResume?: () => void }} props
 */
export function Toast({
  message,
  type = 'message',
  actionLabel,
  onAction,
  onDismiss,
  onPause,
  onResume,
}) {
  const [hovered, setHovered] = useState(false);

  return (
    <div
      className="pointer-events-none fixed bottom-4 right-4 z-[9999] w-[min(420px,calc(100vw-32px))]"
      onMouseEnter={() => {
        setHovered(true);
        onPause?.();
      }}
      onMouseLeave={() => {
        setHovered(false);
        onResume?.();
      }}
      onFocus={onPause}
      onBlur={onResume}
    >
      <div
        role="status"
        style={{ transition: 'transform .35s cubic-bezier(.25,.75,.6,.98)' }}
        className={`pointer-events-auto box-border rounded-12 p-4 shadow-modal ${
          TONE_CLS[type] || TONE_CLS.message
        } ${hovered ? 'scale-100' : ''}`}
      >
        <div className="flex flex-col gap-2 text-14 font-medium leading-[21px]">
          <div className="flex items-center justify-between gap-4">
            <span>{message}</span>
            {!actionLabel && onDismiss && (
              <button
                type="button"
                aria-label="Dismiss"
                onClick={onDismiss}
                className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-6 border-0 bg-transparent text-current opacity-70 hover:opacity-100"
              >
                <Icon name="close" size={14} />
              </button>
            )}
          </div>
          {actionLabel && onAction && (
            <div className="flex items-center justify-end gap-2">
              {onDismiss && (
                <button
                  type="button"
                  onClick={onDismiss}
                  className="cursor-pointer rounded-6 border-0 bg-transparent px-2.5 py-1 text-13 font-semibold text-current opacity-75 hover:opacity-100"
                >
                  Dismiss
                </button>
              )}
              <button
                type="button"
                onClick={onAction}
                className="cursor-pointer rounded-6 border-0 bg-ink px-3 py-1 text-13 font-semibold text-surface"
              >
                {actionLabel}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Provides `showToast` and `dismissToast` with 6s auto-dismiss paused on hover/focus.
 * @param {{ children: import('react').ReactNode }} props
 */
export function ToastProvider({ children }) {
  const { toast, showToast, dismissToast, pause, resume } = useToastTimer();
  const handleAction = useCallback(() => {
    toast?.onAction?.();
    dismissToast();
  }, [toast, dismissToast]);

  return (
    <ToastContext.Provider value={{ showToast, dismissToast }}>
      {children}
      {toast && (
        <Toast
          {...toast}
          onAction={toast.onAction ? handleAction : undefined}
          onDismiss={dismissToast}
          onPause={pause}
          onResume={resume}
        />
      )}
    </ToastContext.Provider>
  );
}

/** Read `{ showToast, dismissToast }` from `ToastProvider`. */
export function useToast() {
  return useContext(ToastContext);
}
