import { MOVE_ANIMATION } from '../../constants.js';
import { getFadeAnimation } from '../useMoveAnimation/utils.js';
import { PIECE_DRAG_SLOP_PX, SHAKE_ANIMATION, SWING_DIRECTIONS } from './constants.js';

/**
 * @typedef {object} PieceAnimation
 * @property {Keyframe[]} keyframes The keyframes, for `Element.animate`.
 * @property {KeyframeAnimationOptions} options The timing.
 */

/**
 * @typedef {object} ReleaseAnimationParams
 * @property {{ x: number, y: number }} position Where the player let go of the piece, from the
 *   center of its square, in pixels.
 * @property {boolean} reducesMotion Whether the page reduces its motion.
 */

/**
 * Tells whether a pointer moved far enough from where it pressed a piece to drag it, rather than
 * click it.
 *
 * @param {object} params
 * @param {{ x: number, y: number }} params.start Where the pointer pressed, in pixels.
 * @param {{ x: number, y: number }} params.point Where the pointer is now.
 * @returns {boolean} `true` past `PIECE_DRAG_SLOP_PX`; `false` for a point that is not a number.
 * @example
 * isDragMove({ start: { x: 0, y: 0 }, point: { x: 6, y: 8 } }); // true, 10 px away
 * isDragMove({ start: { x: 0, y: 0 }, point: { x: 0, y: 8 } }); // false, 8 px away
 */
export function isDragMove({ start, point }) {
  const distance = Math.hypot(point.x - start.x, point.y - start.y);
  return Number.isFinite(distance) && distance > PIECE_DRAG_SLOP_PX;
}

/**
 * Writes a distance as a value of the CSS `translate` property.
 *
 * @param {{ x: number, y: number }} distance The distance, in pixels.
 * @returns {string} The value, such as `'12px -4px'`.
 */
export function toTranslate({ x, y }) {
  return `${x}px ${y}px`;
}

/** The place of a piece on its own square. */
const AT_HOME = toTranslate({ x: 0, y: 0 });

/**
 * Builds the slide of a piece back to its square, from where the player let go of it, such as
 * off the board; when the page reduces its motion, a fade on its square instead.
 *
 * @param {ReleaseAnimationParams} params
 * @returns {PieceAnimation} The animation, of the `translate` property.
 * @example
 * getReturnAnimation({ position: { x: 90, y: 0 }, reducesMotion: false }).keyframes;
 * // [{ translate: '90px 0px' }, { translate: '0px 0px' }]
 */
export function getReturnAnimation({ position, reducesMotion }) {
  if (reducesMotion) return getFadeAnimation();
  return {
    keyframes: [{ translate: toTranslate(position) }, { translate: AT_HOME }],
    options: { duration: MOVE_ANIMATION.durationMs, easing: MOVE_ANIMATION.easing },
  };
}

/**
 * Builds the shake of a piece dropped on a square it cannot reach: it swings from side to side
 * for 200 ms where the player let go of it, then slides back to its square; when the page reduces
 * its motion, a fade on its square instead.
 *
 * @param {ReleaseAnimationParams} params
 * @returns {PieceAnimation} The animation, of the `translate` property.
 * @example
 * getShakeAnimation({ position: { x: 90, y: 0 }, reducesMotion: false }).keyframes[1];
 * // { translate: '96px 0px', offset: 0.095… }
 */
export function getShakeAnimation({ position, reducesMotion }) {
  if (reducesMotion) return getFadeAnimation();
  const { durationMs, amplitudePx, swingCount } = SHAKE_ANIMATION;
  const totalMs = durationMs + MOVE_ANIMATION.durationMs;
  const shakeEnd = durationMs / totalMs;
  const swings = Array.from({ length: swingCount }, (_, index) => {
    const direction = SWING_DIRECTIONS[index % SWING_DIRECTIONS.length];
    const x = position.x + direction * amplitudePx;
    return {
      translate: toTranslate({ x, y: position.y }),
      offset: (shakeEnd * (index + 1)) / (swingCount + 1),
    };
  });
  return {
    keyframes: [
      { translate: toTranslate(position), offset: 0 },
      ...swings,
      { translate: toTranslate(position), offset: shakeEnd, easing: MOVE_ANIMATION.easing },
      { translate: AT_HOME, offset: 1 },
    ],
    options: { duration: totalMs },
  };
}
