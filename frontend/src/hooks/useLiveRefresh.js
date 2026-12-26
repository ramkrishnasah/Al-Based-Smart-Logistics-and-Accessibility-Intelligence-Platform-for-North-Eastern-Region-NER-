import { useEffect, useRef } from 'react';

/**
 * Re-runs `callback` on an interval while the browser tab is visible,
 * and triggers an immediate refresh when the user returns to the tab.
 */
export default function useLiveRefresh(callback, intervalMs = 20000, enabled = true) {
  const cbRef = useRef(callback);
  useEffect(() => {
    cbRef.current = callback;
  }, [callback]);

  useEffect(() => {
    if (!enabled) return undefined;
    const run = () => {
      if (document.visibilityState === 'visible') {
        cbRef.current?.();
      }
    };
    const timer = setInterval(run, intervalMs);
    document.addEventListener('visibilitychange', run);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', run);
    };
  }, [intervalMs, enabled]);
}
