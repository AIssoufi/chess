import { DAY_AND_YEAR_FORMAT, DAY_FORMAT, DAY_LABELS } from '../constants.js';

/**
 * Tells whether two moments fall on the same day, in the time zone of the device.
 *
 * @param {object} params
 * @param {Date} params.first The first moment.
 * @param {Date} params.second The second moment.
 * @returns {boolean} `false` too when one of them is no date.
 */
function isSameDay({ first, second }) {
  return first.toDateString() === second.toDateString();
}

/**
 * Words the day a game ended, as the history shows it.
 *
 * @param {object} params
 * @param {string} params.endedAt When the game ended, in ISO 8601.
 * @param {number} params.now The present moment, in milliseconds since 1970.
 * @returns {string} « Aujourd’hui », « Hier », « 3 déc. », or « 3 déc. 2025 » for another year than
 *   the present one, in the time zone of the device; an empty string for a value that is no date.
 * @example
 * formatDay({ endedAt: '2026-12-03T18:20:00.000Z', now: Date.parse('2026-12-26T09:00:00Z') });
 * // '3 déc.'
 */
export function formatDay({ endedAt, now }) {
  const end = new Date(endedAt);
  const isDate = !Number.isNaN(end.getTime());
  if (!isDate) return '';
  const today = new Date(now);
  if (isSameDay({ first: end, second: today })) return DAY_LABELS.today;
  const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
  if (isSameDay({ first: end, second: yesterday })) return DAY_LABELS.yesterday;
  const isThisYear = end.getFullYear() === today.getFullYear();
  return (isThisYear ? DAY_FORMAT : DAY_AND_YEAR_FORMAT).format(end);
}
