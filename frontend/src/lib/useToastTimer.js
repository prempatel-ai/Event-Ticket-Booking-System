import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Manage single active toast state with 6s auto-dismiss paused on hover/focus.
 */
export function useToastTimer() {
  const [toast, setToast] = useState(null);
  const timerRef = useRef(null);
  const clearTimer = () => clearTimeout(timerRef.current);
  const schedule = useCallback(() => {
    clearTimer();
    timerRef.current = setTimeout(() => setToast(null), 6000);
  }, []);
  const dismissToast = useCallback(() => {
    clearTimer();
    setToast(null);
  }, []);
  const showToast = useCallback(
    (next) => {
      setToast(next);
      schedule();
    },
    [schedule]
  );
  useEffect(() => clearTimer, []);
  return { toast, showToast, dismissToast, pause: clearTimer, resume: schedule };
}
