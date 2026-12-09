import { MS_PER_S } from './constants.js';

/**
 * Counts the whole seconds left until an instant, rounded up, so that « 1 s » shows until the end.
 *
 * @param {object} params
 * @param {number | null} params.endsAt When the countdown ends, in milliseconds since the epoch;
 *   `null` before it starts.
 * @param {number} params.now The time now, in the same unit.
 * @returns {number} The seconds left, 0 once it is over or before it starts.
 * @example
 * getSecondsLeft({ endsAt: 60_000, now: 500 }); // 60
 */
export function getSecondsLeft({ endsAt, now }) {
  const isRunning = Number.isFinite(endsAt) && Number.isFinite(now) && endsAt > now;
  return isRunning ? Math.ceil((endsAt - now) / MS_PER_S) : 0;
}
