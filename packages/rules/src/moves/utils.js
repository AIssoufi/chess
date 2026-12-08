import { isColor } from '../colors/utils.js';
import { isSquare } from '../squares/utils.js';
import { PROMOTION_RANKS } from './constants.js';

/**
 * Tells whether a piece belongs to the opponent of the given color, so that a move onto its
 * square captures it.
 *
 * @param {object | null} [params]
 * @param {{ color: string } | null | undefined} params.piece The piece on the target square, if
 *   any.
 * @param {'white' | 'black'} params.color The color of the moving piece.
 * @returns {boolean} true for a piece of another color, false for an empty square or a piece of
 *   the same color, and for a missing or unknown color.
 * @example
 * isOpponentPiece({ piece: { type: 'pawn', color: 'black' }, color: 'white' }); // true
 */
export function isOpponentPiece(params) {
  const { piece, color } = params ?? {};
  return isColor(color) && Boolean(piece) && piece.color !== color;
}

/**
 * Tells whether moving a piece to a square promotes it: a pawn that reaches the last rank in its
 * direction, which `Chessboard#move` leaves pending until `promote` names the new piece.
 *
 * @param {object | null} [params]
 * @param {{ type: string, color: string } | null | undefined} params.piece The moving piece, if
 *   any.
 * @param {string} params.to The square the piece moves to.
 * @returns {boolean} true for a pawn moving to its promotion rank, false for any other piece or
 *   square, and for a missing piece, an unknown color or a value that is not a square.
 * @example
 * isPromotionMove({ piece: { type: 'pawn', color: 'black' }, to: 'c1' }); // true
 */
export function isPromotionMove(params) {
  const { piece, to } = params ?? {};
  const isPawnOfColor = piece?.type === 'pawn' && isColor(piece.color);
  if (!isPawnOfColor || !isSquare(to)) return false;

  const toRank = to[1];
  return toRank === PROMOTION_RANKS[piece.color];
}
