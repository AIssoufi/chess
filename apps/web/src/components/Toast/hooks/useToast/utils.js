import { TOAST_DURATION_MS } from '../../constants.js';

/**
 * Tells whether a value is a time a toast can stay: a finite number of milliseconds above 0.
 *
 * @param {unknown} value The value.
 * @returns {boolean} `true` for a positive finite number.
 */
function isToastDuration(value) {
  return Number.isFinite(value) && value > 0;
}

/**
 * Gives the time a toast stays: the time asked for that toast, or else the default of the screen,
 * or else the 4 seconds of the design system, each when it is a positive number.
 *
 * @param {object} params
 * @param {unknown} [params.requestedMs] The time asked for this toast, in milliseconds.
 * @param {unknown} [params.defaultMs] The time of the toasts of the screen, in milliseconds.
 * @returns {number} The time the toast stays, in milliseconds.
 * @example
 * getToastDurationMs({ requestedMs: 6000, defaultMs: 4000 }); // 6000
 * getToastDurationMs({ requestedMs: -1, defaultMs: 3000 }); // 3000
 */
export function getToastDurationMs({ requestedMs, defaultMs } = {}) {
  if (isToastDuration(requestedMs)) return requestedMs;
  if (isToastDuration(defaultMs)) return defaultMs;
  return TOAST_DURATION_MS;
}
