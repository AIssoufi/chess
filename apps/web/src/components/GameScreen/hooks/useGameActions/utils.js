/**
 * @typedef {object} FindUndoneMoveParams
 * @property {readonly import('../../../../game/types.js').PlayedMove[]} movesBeforeUndo The moves
 *   of the game before the undo.
 * @property {readonly import('../../../../game/types.js').PlayedMove[]} moves The moves left
 *   after it.
 */

/**
 * Finds the first move that an undo took back: the move of the person at the screen, whose piece
 * came back to its square, even when the reply of the computer was taken back after it.
 *
 * @param {FindUndoneMoveParams} params
 * @returns {import('../../../../game/types.js').PlayedMove | null} The move, or `null` when the
 *   undo left as many moves as before, or more.
 * @example
 * // 1. e4 e5 taken back together against the computer:
 * findUndoneMove({ movesBeforeUndo: [e4, e5], moves: [] }); // e4, whose piece came back to e2
 */
export function findUndoneMove({ movesBeforeUndo, moves }) {
  const hasTakenBackMoves = moves.length < movesBeforeUndo.length;
  if (!hasTakenBackMoves) return null;
  return movesBeforeUndo[moves.length];
}
