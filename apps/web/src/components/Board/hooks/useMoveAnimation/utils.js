import { CASTLING_ROOK_ANIMATION, FADE_ANIMATION, MOVE_ANIMATION } from '../../constants.js';
import { getDisplayPosition } from '../../utils/squares.js';

/**
 * Measures how far a piece travels on the screen, from the square it left to the one it reached.
 *
 * @param {object} params
 * @param {string} params.from The square it left.
 * @param {string} params.to The square it reached.
 * @param {'white' | 'black'} params.orientation The side shown at the bottom.
 * @param {number} params.squareSize The width of a square, in pixels.
 * @returns {{ x: number, y: number }} Where the piece starts, from the square it reached, in
 *   pixels.
 * @example
 * getTravel({ from: 'e2', to: 'e4', orientation: 'white', squareSize: 75 }); // { x: 0, y: 150 }
 */
export function getTravel({ from, to, orientation, squareSize }) {
  const start = getDisplayPosition({ square: from, orientation });
  const end = getDisplayPosition({ square: to, orientation });
  return { x: (start.column - end.column) * squareSize, y: (start.row - end.row) * squareSize };
}

/**
 * Writes a translation as a CSS transform.
 *
 * @param {{ x: number, y: number }} offset The translation, in pixels.
 * @returns {string} The transform.
 */
function translate({ x, y }) {
  return `translate(${x}px, ${y}px)`;
}

/** The resting place of a piece. */
const AT_REST = translate({ x: 0, y: 0 });

/**
 * Builds the slide of a moved piece: from where it was, to its square, with a bounce on arrival.
 *
 * @param {{ x: number, y: number }} travel Where the piece starts, as `getTravel` measures it.
 * @returns {{ keyframes: Keyframe[], options: KeyframeAnimationOptions }} The animation.
 */
export function getSlideAnimation(travel) {
  const { durationMs, easing, bouncePx, arrivalOffset, bounceOffset } = MOVE_ANIMATION;
  return {
    keyframes: [
      { transform: translate(travel) },
      { transform: AT_REST, offset: arrivalOffset },
      { transform: translate({ x: 0, y: -bouncePx }), offset: bounceOffset },
      { transform: AT_REST },
    ],
    options: { duration: durationMs, easing },
  };
}

/**
 * Builds the jump of the rook of a castling: it leaves after the king and passes over it in an
 * arc.
 *
 * @param {object} params
 * @param {{ x: number, y: number }} params.travel Where the rook starts, as `getTravel` measures it.
 * @param {number} params.squareSize The width of a square, in pixels.
 * @returns {{ keyframes: Keyframe[], options: KeyframeAnimationOptions }} The animation.
 */
export function getRookJumpAnimation({ travel, squareSize }) {
  const { durationMs, delayMs, arcHeightInSquares, arcOffset } = CASTLING_ROOK_ANIMATION;
  const top = {
    x: travel.x * arcOffset,
    y: travel.y * arcOffset - arcHeightInSquares * squareSize,
  };
  return {
    keyframes: [
      { transform: translate(travel) },
      { transform: translate(top), offset: arcOffset },
      { transform: AT_REST },
    ],
    // The rook stays where it was until it leaves, rather than showing on its new square first.
    options: {
      duration: durationMs,
      delay: delayMs,
      easing: MOVE_ANIMATION.easing,
      fill: 'backwards',
    },
  };
}

/**
 * Builds the fade that replaces the moves when the device asks for reduced motion.
 *
 * @returns {{ keyframes: Keyframe[], options: KeyframeAnimationOptions }} The animation.
 */
export function getFadeAnimation() {
  return {
    keyframes: [{ opacity: 0 }, { opacity: 1 }],
    options: { duration: FADE_ANIMATION.durationMs, easing: FADE_ANIMATION.easing },
  };
}

/**
 * @typedef {object} MoveAnimationsParams
 * @property {import('../../../../game/types.js').PlayedMove} move The move just played.
 * @property {'white' | 'black'} orientation The side shown at the bottom.
 * @property {number} squareSize The width of a square, in pixels.
 * @property {boolean} reducesMotion Whether the page reduces its motion.
 * @property {{ x: number, y: number } | null} [dropPosition] Where the player let go of the piece,
 *   from the center of the square it reached, when it was dragged there: its slide starts there.
 */

/**
 * Tells where the piece of a move was let go, when the player dropped it there.
 *
 * @param {object} params
 * @param {import('../../../../game/types.js').PlayedMove} params.move The move just played.
 * @param {import('../usePieceDrag/usePieceDrag.js').DroppedMove | null} [params.droppedMove] The
 *   move the player just dropped, if any.
 * @returns {{ x: number, y: number } | null} Where its piece was let go, from the center of the
 *   square it reached, or `null` for a move played otherwise, such as by a click or the engine.
 * @example
 * getDropPosition({ move: e2e4, droppedMove: { from: 'e2', to: 'e4', position: { x: 9, y: 0 } } });
 * // { x: 9, y: 0 }
 */
export function getDropPosition({ move, droppedMove = null }) {
  const isDropped = droppedMove?.from === move.from && droppedMove?.to === move.to;
  return isDropped ? droppedMove.position : null;
}

/**
 * Lists the animations of a move: the slide of its piece, from the square it left or from where
 * the player dropped it, and the jump of the rook of a castling; under reduced motion, a fade of
 * each instead.
 *
 * @param {MoveAnimationsParams} params
 * @returns {{ square: string, animation: { keyframes: Keyframe[],
 *   options: KeyframeAnimationOptions } }[]} The animations, by the square of the piece they move.
 * @example
 * getMoveAnimations({ move: e2e4, orientation: 'white', squareSize: 75, reducesMotion: true });
 * // [{ square: 'e4', animation: { keyframes: [{ opacity: 0 }, { opacity: 1 }], … } }]
 */
export function getMoveAnimations({
  move,
  orientation,
  squareSize,
  reducesMotion,
  dropPosition = null,
}) {
  const { from, to, rook } = move;
  if (reducesMotion) {
    const squares = rook ? [to, rook.to] : [to];
    return squares.map((square) => ({ square, animation: getFadeAnimation() }));
  }
  const travel = dropPosition ?? getTravel({ from, to, orientation, squareSize });
  const animations = [{ square: to, animation: getSlideAnimation(travel) }];
  if (rook) {
    const rookTravel = getTravel({ ...rook, orientation, squareSize });
    const animation = getRookJumpAnimation({ travel: rookTravel, squareSize });
    animations.push({ square: rook.to, animation });
  }
  return animations;
}
