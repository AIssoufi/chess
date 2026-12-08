import { BOARD_SIZE } from '@chess/rules';
import { useLayoutEffect, useRef } from 'react';
import { REDUCED_MOTION_QUERY } from '../../constants.js';
import { getMoveAnimations } from './utils.js';

/**
 * @typedef {object} MoveAnimationParams
 * @property {import('react').RefObject<HTMLElement | null>} boardRef The element of the board,
 *   whose squares carry their square in `data-square` and their piece in a `[data-piece]` child.
 * @property {import('../../../../game/types.js').PlayedMove | null} freshMove The move just played,
 *   as `useFreshMove` tells it, `null` when there is none to animate.
 * @property {'white' | 'black'} orientation The side shown at the bottom.
 */

/**
 * Tells whether the device asks for reduced motion.
 *
 * @returns {boolean} `true` when it does; `false` without `matchMedia`.
 */
function prefersReducedMotion() {
  return window.matchMedia?.(REDUCED_MOTION_QUERY).matches === true;
}

/**
 * Plays an animation on the piece of a square, with the Web Animations API, which the Content
 * Security Policy allows where it refuses a style attribute.
 *
 * @param {object} params
 * @param {HTMLElement} params.board The element of the board.
 * @param {string} params.square The square of the piece.
 * @param {{ keyframes: Keyframe[], options: KeyframeAnimationOptions }} params.animation The
 *   animation.
 */
function animatePiece({ board, square, animation }) {
  const piece = board.querySelector(`[data-square="${square}"] [data-piece]`);
  if (typeof piece?.animate !== 'function') return;
  piece.animate(animation.keyframes, animation.options);
}

/**
 * Animates the move just played: the piece slides from the square it left, and the rook of a
 * castling jumps over its king; under reduced motion, both fade in. Each move plays once, even
 * when the board turns or renders again while it lasts.
 *
 * @param {MoveAnimationParams} params
 */
export function useMoveAnimation({ boardRef, freshMove, orientation }) {
  const animatedMoveRef = useRef(null);

  useLayoutEffect(() => {
    const board = boardRef.current;
    const isNewMove = freshMove !== null && freshMove !== animatedMoveRef.current;
    if (!board || !isNewMove) return;
    animatedMoveRef.current = freshMove;

    const animations = getMoveAnimations({
      move: freshMove,
      orientation,
      squareSize: board.clientWidth / BOARD_SIZE,
      reducesMotion: prefersReducedMotion(),
    });
    for (const { square, animation } of animations) animatePiece({ board, square, animation });
  }, [boardRef, freshMove, orientation]);
}
