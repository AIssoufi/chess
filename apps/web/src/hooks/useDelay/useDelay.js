import { useEffect, useState } from 'react';

/**
 * Tells when a component has been on the screen for a while, such as a skeleton that shows only
 * after 200 ms, so that a fast answer never flashes one. A new delay starts the wait again.
 *
 * @param {number} delayMs How long to wait, in milliseconds.
 * @returns {boolean} `false` during the delay, `true` after it.
 * @example
 * const hasWaited = useDelay(200);
 */
export function useDelay(delayMs) {
  const [elapsedMs, setElapsedMs] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => setElapsedMs(delayMs), delayMs);
    return () => clearTimeout(timer);
  }, [delayMs]);

  return elapsedMs === delayMs;
}
