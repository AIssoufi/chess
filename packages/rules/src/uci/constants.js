import { PIECE_LETTERS } from '../fen/constants.js';
import { PROMOTION_PIECE_TYPES } from '../moves/constants.js';

/**
 * A move in the long algebraic notation of UCI: the square the piece leaves, the square it
 * reaches, then the lowercase letter of the promotion piece, if any, with nothing around them
 * (`e2e4`, `e7e8q`). Its groups are the two squares and the letter.
 */
export const UCI_MOVE_PATTERN = /^([a-h][1-8])([a-h][1-8])([qrbn])?$/;

/** The UCI letter of each promotion piece type: its lowercase FEN letter. */
export const PROMOTION_LETTERS = Object.freeze(
  Object.fromEntries(PROMOTION_PIECE_TYPES.map((type) => [type, PIECE_LETTERS[type]]))
);

/** The promotion piece type of each UCI letter: `PROMOTION_LETTERS` the other way round. */
export const PROMOTION_TYPES = Object.freeze(
  Object.fromEntries(Object.entries(PROMOTION_LETTERS).map(([type, letter]) => [letter, type]))
);
