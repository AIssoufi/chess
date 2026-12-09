import { CAPTURE_FLIGHT } from './constants.js';

/**
 * @typedef {object} ScreenBox
 * @property {number} left From the left of the window, in CSS pixels.
 * @property {number} top From the top of the window, in CSS pixels.
 * @property {number} width In CSS pixels.
 * @property {number} height In CSS pixels.
 */

/**
 * @typedef {object} PieceAnimation
 * @property {Keyframe[]} keyframes The keyframes, of `transform` or `opacity` only.
 * @property {KeyframeAnimationOptions} options The duration, the easing and the fill.
 */

/**
 * Tells whether a value is a box that a piece can be laid over: a place and a size that are
 * numbers, and a height above zero, which sets the scale.
 *
 * @param {unknown} box The value.
 * @returns {boolean} Whether it is such a box.
 */
function isMeasurable(box) {
  const sides = [box?.left, box?.top, box?.width, box?.height];
  return sides.every(Number.isFinite) && box.height > 0;
}

/**
 * Finds the center of a box.
 *
 * @param {ScreenBox} box The box.
 * @returns {{ x: number, y: number }} Its center, in CSS pixels.
 */
function getCenter({ left, top, width, height }) {
  return { x: left + width / 2, y: top + height / 2 };
}

/**
 * @typedef {object} PlaceOverParams
 * @property {ScreenBox} piece The box of the flying piece, without its animation.
 * @property {ScreenBox} box The box to cover.
 */

/**
 * Writes the transform that lays the flying piece over a box: centered on its center and as tall,
 * the piece scaling from its own center.
 *
 * @param {PlaceOverParams} params
 * @returns {string} The transform.
 */
function placeOver({ piece, box }) {
  const start = getCenter(piece);
  const end = getCenter(box);
  const scale = box.height / piece.height;
  return `translate(${end.x - start.x}px, ${end.y - start.y}px) scale(${scale})`;
}

/**
 * @typedef {object} FlightAnimationParams
 * @property {ScreenBox} piece The box of the flying piece on the screen, without its animation.
 * @property {ScreenBox} from The box of the glyph of the piece taken, on its square.
 * @property {ScreenBox} to The box of the glyph where it lands, in the reserve.
 */

/**
 * Builds the flight of a piece taken: laid over its glyph on its square, it moves and shrinks to
 * its glyph in the reserve, where it stays until it is removed. The glyphs keep a line height of
 * 1, so their heights are their sizes.
 *
 * @param {FlightAnimationParams} params
 * @returns {PieceAnimation | null} The animation, or `null` when a box is missing or has no height.
 * @example
 * getFlightAnimation({
 *   piece: { left: 0, top: 0, width: 60, height: 60 },
 *   from: { left: 100, top: 100, width: 60, height: 60 },
 *   to: { left: 400, top: 20, width: 16, height: 18 },
 * });
 * // keyframes: translate(100px, 100px) scale(1), then translate(378px, -1px) scale(0.3)
 */
export function getFlightAnimation({ piece, from, to }) {
  const canLayOver = [piece, from, to].every(isMeasurable);
  if (!canLayOver) return null;
  return {
    keyframes: [
      { transform: placeOver({ piece, box: from }) },
      { transform: placeOver({ piece, box: to }) },
    ],
    options: {
      duration: CAPTURE_FLIGHT.durationMs,
      easing: CAPTURE_FLIGHT.easing,
      fill: 'forwards',
    },
  };
}

/**
 * Builds the wait of the glyph where a piece taken lands: hidden while the piece flies, it shows
 * in its place as the piece lands.
 *
 * @returns {PieceAnimation} The animation.
 */
export function getLandingAnimation() {
  return {
    keyframes: [{ opacity: 0 }, { opacity: 0 }],
    options: { duration: CAPTURE_FLIGHT.durationMs },
  };
}
