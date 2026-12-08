import {
  CAPTURED_PIECE_ORDER,
  PIECE_GLYPHS,
  PIECE_VALUES,
  TEXT_PRESENTATION_SELECTOR,
} from '../constants.js';

/**
 * Returns the glyph of a piece, followed by the selector that keeps it out of the emoji style.
 *
 * @param {unknown} type The type of the piece.
 * @returns {string} The glyph, such as `'♞︎'`, or an empty string for an unknown type.
 * @example
 * getPieceGlyph('knight'); // '♞︎'
 * getPieceGlyph('dragon'); // ''
 */
export function getPieceGlyph(type) {
  const isKnownType = typeof type === 'string' && Object.hasOwn(PIECE_GLYPHS, type);
  return isKnownType ? `${PIECE_GLYPHS[type]}${TEXT_PRESENTATION_SELECTOR}` : '';
}

/**
 * Lists the pieces that a color took from the other, as the player strip shows them: the pawns
 * first, the queen last.
 *
 * @param {object} params
 * @param {readonly import('../types.js').PlayedMove[]} params.moves The moves of the game.
 * @param {'white' | 'black'} params.color The color that took the pieces.
 * @returns {string[]} The types of the pieces taken, in that order.
 * @example
 * getCapturedTypes({ moves, color: 'white' }); // ['pawn', 'pawn', 'knight']
 */
export function getCapturedTypes({ moves, color }) {
  const isCaptureOfColor = (move) => move.piece.color === color && move.captured !== null;
  return moves
    .filter(isCaptureOfColor)
    .map((move) => move.captured.type)
    .sort(
      (first, second) => CAPTURED_PIECE_ORDER.indexOf(first) - CAPTURED_PIECE_ORDER.indexOf(second)
    );
}

/**
 * Counts how many pawns of material a color has over the other, from the pieces on the board, so
 * that a promotion counts too.
 *
 * @param {object} params
 * @param {Readonly<Record<string, import('../types.js').Piece>>} params.pieces The pieces by square.
 * @param {'white' | 'black'} params.color The color whose advantage is counted.
 * @returns {number} The advantage, negative when the other color is ahead.
 * @example
 * getMaterialAdvantage({ pieces: { e1: whiteKing, d1: whiteQueen, e8: blackKing }, color: 'white' }); // 9
 */
export function getMaterialAdvantage({ pieces, color }) {
  let advantage = 0;
  for (const piece of Object.values(pieces)) {
    const value = PIECE_VALUES[piece.type] ?? 0;
    advantage += piece.color === color ? value : -value;
  }
  return advantage;
}
