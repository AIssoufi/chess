import { useLayoutEffect, useRef } from 'react';

/**
 * @typedef {object} BoardCapture
 * @property {string} square The square of the piece taken, which differs from the square reached
 *   for an en passant capture.
 * @property {import('../../../../game/types.js').Piece} piece The piece taken.
 * @property {DOMRect} box The box of that square on the screen.
 * @property {DOMRect} pieceBox The box of the glyph of the piece taken on the screen, which the
 *   board hides for its screen to fly it away; the box of its square when it shows no glyph.
 */

/**
 * @typedef {object} CaptureSignalParams
 * @property {import('react').RefObject<HTMLElement | null>} boardRef The element of the board,
 *   whose squares carry their square in `data-square`.
 * @property {import('../../../../game/types.js').PlayedMove | null} freshMove The move just played,
 *   as `useFreshMove` tells it, `null` when there is none.
 * @property {(capture: BoardCapture) => void} [onCapture] Called once for each move just played
 *   that takes a piece.
 */

/**
 * Tells the screen of a board that the move just played took a piece, and where its square and its
 * glyph are on the screen, so that the layer of particles bursts it there and the piece flies from
 * there to the reserve of the player who took it. Each capture is told once, even when
 * the board renders again while it lasts; a board that turns afterwards tells nothing more.
 *
 * @param {CaptureSignalParams} params
 */
export function useCaptureSignal({ boardRef, freshMove, onCapture }) {
  const signalledMoveRef = useRef(null);

  useLayoutEffect(() => {
    const board = boardRef.current;
    const isNewCapture = Boolean(freshMove?.captured) && freshMove !== signalledMoveRef.current;
    if (!board || !isNewCapture) return;
    signalledMoveRef.current = freshMove;

    const square = freshMove.capturedSquare ?? freshMove.to;
    const element = board.querySelector(`[data-square="${square}"]`);
    if (!element) return;
    const box = element.getBoundingClientRect();
    const pieceBox = element.querySelector('[data-taken]')?.getBoundingClientRect() ?? box;
    onCapture?.({ square, piece: freshMove.captured, box, pieceBox });
  }, [boardRef, freshMove, onCapture]);
}
