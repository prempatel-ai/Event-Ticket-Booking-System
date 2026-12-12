import { createContext, useContext } from 'react';
import { useToastTimer } from '../lib/useToastTimer.js';

const ToastContext = createContext({ showToast: () => {}, dismissToast: () => {} });

/**
 * Single floating status toast matching `Form.dc.html`.
 * @param {{ message: string, actionLabel?: string, onAction?: () => void, onPause?: () => void, onResume?: () => void }} props
 */
export function Toast({ message, actionLabel, onAction, onPause, onResume }) {
  return (
    <div
      role="status"
      onMouseEnter={onPause}
      onMouseLeave={onResume}
      onFocus={onPause}
      onBlur={onResume}
      className="fixed left-4 right-4 bottom-20 md:left-[300px] md:right-auto md:bottom-[28px] z-50 bg-ink text-surface py-3.5 px-5 rounded-10 text-14 font-semibold flex items-center gap-3 shadow-modal"
    >
      <span>{message}</span>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="bg-transparent border-0 p-0 text-surface font-semibold text-14 underline cursor-pointer"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

/**
 * Provides `showToast` and `dismissToast` with 6s auto-dismiss paused on hover/focus.
 * @param {{ children: import('react').ReactNode }} props
 */
export function ToastProvider({ children }) {
  const { toast, showToast, dismissToast, pause, resume } = useToastTimer();
  return (
    <ToastContext.Provider value={{ showToast, dismissToast }}>
      {children}
      {toast && <Toast {...toast} onPause={pause} onResume={resume} />}
    </ToastContext.Provider>
  );
}

/** @returns {{ showToast: (t: { message: string, actionLabel?: string, onAction?: () => void }) => void, dismissToast: () => void }} */
export function useToast() {
  return useContext(ToastContext);
}
