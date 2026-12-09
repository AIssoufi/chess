import { DISMISS_HEIGHT_FRACTION, MIN_DISMISS_OFFSET_PX } from './constants.js';

/**
 * Tells how far down the player dragged the sheet: a drag upward leaves it where it is.
 *
 * @param {object} params
 * @param {number} params.startY Where the drag started, from the top of the window, in pixels.
 * @param {number} params.y Where the pointer is now.
 * @returns {number} The distance down, in pixels, `0` for a drag upward or a position that is not
 *   a number.
 * @example
 * getDragOffset({ startY: 600, y: 680 }); // 80
 * getDragOffset({ startY: 600, y: 550 }); // 0
 */
export function getDragOffset({ startY, y }) {
  const offset = y - startY;
  const isDownward = Number.isFinite(offset) && offset > 0;
  return isDownward ? offset : 0;
}

/**
 * Tells whether a drag closes the sheet: a quarter of its height, and never less than
 * `MIN_DISMISS_OFFSET_PX`.
 *
 * @param {object} params
 * @param {number} params.offset How far down the sheet was dragged, in pixels.
 * @param {number} [params.height] The height of the sheet, in pixels.
 * @returns {boolean} `true` when the sheet closes.
 * @example
 * isDismissDrag({ offset: 120, height: 400 }); // true
 * isDismissDrag({ offset: 50, height: 160 }); // false, under the 64 px of a short sheet
 */
export function isDismissDrag({ offset, height }) {
  const isKnownHeight = Number.isFinite(height) && height > 0;
  const heightThreshold = isKnownHeight ? height * DISMISS_HEIGHT_FRACTION : 0;
  const threshold = Math.max(MIN_DISMISS_OFFSET_PX, heightThreshold);
  return Number.isFinite(offset) && offset >= threshold;
}
