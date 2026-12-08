import { SPECIAL_MOVES } from '../../moves/constants.js';
import { ENGLISH_PIECE_LETTERS } from '../constants.js';

/**
 * The piece type of each letter of English SAN, `ENGLISH_PIECE_LETTERS` the other way round: a
 * move without a letter is a pawn move.
 */
export const ENGLISH_PIECE_TYPES = Object.freeze(
  Object.fromEntries(
    Object.entries(ENGLISH_PIECE_LETTERS)
      .filter(([, letter]) => letter !== '')
      .map(([type, letter]) => [letter, type])
  )
);

/**
 * The special move of each castling as the SAN reader accepts it: with the letter O, as the
 * standard writes it, or with the digit zero, as some programs and players write it.
 */
export const CASTLING_MOVES_BY_SAN = Object.freeze({
  'O-O': SPECIAL_MOVES.kingsideCastling,
  'O-O-O': SPECIAL_MOVES.queensideCastling,
  '0-0': SPECIAL_MOVES.kingsideCastling,
  '0-0-0': SPECIAL_MOVES.queensideCastling,
});

/**
 * A move in English SAN, as the SAN reader accepts it: a castling (`O-O`, `0-0-0`), or the letter
 * of a piece (none for a pawn), the file and the rank it leaves when they are written, `x` for a
 * capture, the target square and the new piece of a promotion, with or without `=`; then an
 * optional `+` or `#` and one of the six move suffix annotations of the standard (section
 * 8.2.3.8): `!`, `?`, `!!`, `??`, `!?` or `?!`. The named groups hold each part.
 */
export const SAN_MOVE_PATTERN =
  /^(?:(?<castling>O-O(?:-O)?|0-0(?:-0)?)|(?<letter>[KQRBN])?(?<fromFile>[a-h])?(?<fromRank>[1-8])?(?<capture>x)?(?<to>[a-h][1-8])(?:=?(?<promotion>[QRBN]))?)[+#]?(?:[!?]{1,2})?$/;
