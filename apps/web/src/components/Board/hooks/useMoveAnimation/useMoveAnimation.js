import { BOARD_SIZE } from '@chess/rules';
import { useLayoutEffect, useRef } from 'react';
import { isMotionReduced } from '../../../../design-system/motion/utils.js';
import { liftPiece, lowerPiece } from '../../utils/pieceLift.js';
import { getDropPosition, getMoveAnimations } from './utils.js';

/**
 * @typedef {object} MoveAnimationParams
 * @property {import('react').RefObject<HTMLElement | null>} boardRef The element of the board,
 *   whose squares carry their square in `data-square` and their piece in a `[data-piece]` child.
 * @property {import('../../../../game/types.js').PlayedMove | null} freshMove The move just played,
 *   as `useFreshMove` tells it, `null` when there is none to animate.
 * @property {'white' | 'black'} orientation The side shown at the bottom.
 * @property {import('react').RefObject<import('../usePieceDrag/usePieceDrag.js').DroppedMove
 *   | null>} [droppedMoveRef] The move the player just dropped, whose piece slides from where it
 *   was let go rather than from the square it left; each render clears it once read.
 */

/**
 * Plays an animation on the piece of a square, with the Web Animations API, which the Content
 * Security Policy allows where it refuses a style attribute. A piece that the player dropped plays
 * it in the top layer of the page, as it was dragged, so that the edge of the board never cuts it
 * (deviation #395), and goes back into the board at its end.
 *
 * @param {object} params
 * @param {HTMLElement} params.board The element of the board.
 * @param {string} params.square The square of the piece.
 * @param {{ keyframes: Keyframe[], options: KeyframeAnimationOptions }} params.animation The
 *   animation.
 * @param {boolean} [params.isDropped] Whether the player dropped the piece there.
 */
function animatePiece({ board, square, animation, isDropped = false }) {
  const piece = board.querySelector(`[data-square="${square}"] [data-piece]`);
  if (typeof piece?.animate !== 'function') return;
  const playing = piece.animate(animation.keyframes, animation.options);
  const isSettlingFromDrop = isDropped && Boolean(playing);
  if (!isSettlingFromDrop) return;
  liftPiece(piece);
  const land = () => lowerPiece(piece);
  playing.onfinish = land;
  playing.oncancel = land;
}

/**
 * Animates the move just played: the piece slides from the square it left, or settles from where
 * the player dropped it, still above every layer of the page as it was dragged, and the rook of a
 * castling jumps over its king; when the page reduces its
 * motion, for the device or the setting « Réduire les animations », both fade in. Each move plays
 * once, even when the board turns or renders again while it lasts.
 *
 * @param {MoveAnimationParams} params
 */
export function useMoveAnimation({ boardRef, freshMove, orientation, droppedMoveRef }) {
  const animatedMoveRef = useRef(null);

  useLayoutEffect(() => {
    const board = boardRef.current;
    const isNewMove = freshMove !== null && freshMove !== animatedMoveRef.current;
    if (!board || !isNewMove) return;
    animatedMoveRef.current = freshMove;

    const dropPosition = getDropPosition({ move: freshMove, droppedMove: droppedMoveRef?.current });
    const animations = getMoveAnimations({
      move: freshMove,
      orientation,
      squareSize: board.clientWidth / BOARD_SIZE,
      reducesMotion: isMotionReduced(),
      dropPosition,
    });
    for (const { square, animation } of animations) {
      const isDropped = dropPosition !== null && square === freshMove.to;
      animatePiece({ board, square, animation, isDropped });
    }
  }, [boardRef, freshMove, orientation, droppedMoveRef]);

  // A drop belongs to the render that follows it alone: a pawn that asks for its new piece plays
  // its move later, which then slides from its square.
  useLayoutEffect(() => {
    if (droppedMoveRef) droppedMoveRef.current = null;
  });
}
