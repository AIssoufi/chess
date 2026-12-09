import { SPECIAL_MOVES } from '@chess/rules';

/**
 * What a position leaves the side to play in, as `getGameOutcome` tells it, or the resignation
 * of a player, which the position alone never decides.
 */
export const GAME_OUTCOMES = Object.freeze({
  ongoing: 'ongoing',
  check: 'check',
  checkmate: 'checkmate',
  stalemate: 'stalemate',
  draw: 'draw',
  resignation: 'resignation',
});

/**
 * The reason of a draw that the players agreed to, beside the `DRAW_REASONS` of `@chess/rules`,
 * which the position alone decides.
 */
export const AGREED_DRAW_REASON = 'agreement';

/** The value of each piece type in pawns, which the material advantage of a player adds up. */
export const PIECE_VALUES = Object.freeze({
  pawn: 1,
  knight: 3,
  bishop: 3,
  rook: 5,
  queen: 9,
  king: 0,
});

/** The order in which a player strip lists the pieces taken: the pawns first, the queen last. */
export const CAPTURED_PIECE_ORDER = Object.freeze(['pawn', 'knight', 'bishop', 'rook', 'queen']);

/** The files that the rook leaves and reaches in each castling, on the rank of its king. */
export const CASTLING_ROOK_FILES = Object.freeze({
  [SPECIAL_MOVES.kingsideCastling]: Object.freeze({ from: 'h', to: 'f' }),
  [SPECIAL_MOVES.queensideCastling]: Object.freeze({ from: 'a', to: 'd' }),
});
