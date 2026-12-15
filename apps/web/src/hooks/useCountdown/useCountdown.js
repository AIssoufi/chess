import { useCallback, useEffect, useState } from 'react';
import { COUNTDOWN_TICK_MS, MS_PER_S } from './constants.js';
import { getSecondsLeft } from './utils.js';

/**
 * @typedef {object} Countdown
 * @property {number} secondsLeft The whole seconds left, 0 when it is over or not started.
 * @property {(seconds: number) => void} start Starts it again for a number of seconds.
 */

/**
 * Counts down the seconds until an action is allowed again, such as « renvoyez le lien (possible
 * dans 60 s) ». It reads the clock a few times a second while it runs, and stops once it is over.
 *
 * @returns {Countdown} The seconds left and the function that starts it.
 * @example
 * const { secondsLeft, start } = useCountdown();
 * start(60);
 */
export function useCountdown() {
  const [endsAt, setEndsAt] = useState(null);
  const [now, setNow] = useState(() => Date.now());
  const secondsLeft = getSecondsLeft({ endsAt, now });
  const isRunning = secondsLeft > 0;

  useEffect(() => {
    if (!isRunning) return undefined;
    const timer = setInterval(() => setNow(Date.now()), COUNTDOWN_TICK_MS);
    return () => clearInterval(timer);
  }, [isRunning]);

  const start = useCallback((seconds) => {
    const startedAt = Date.now();
    setNow(startedAt);
    setEndsAt(startedAt + seconds * MS_PER_S);
  }, []);

  return { secondsLeft, start };
}
