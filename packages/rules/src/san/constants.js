import { SPECIAL_MOVES } from '../moves/constants.js';

/**
 * The languages of the SAN writer: English, the standard SAN of PGN, and French, which the move
 * lists show.
 */
export const SAN_LANGUAGES = Object.freeze({
  english: 'en',
  french: 'fr',
});

/** The language of the SAN writer when the caller names none: standard English SAN. */
export const DEFAULT_SAN_LANGUAGE = SAN_LANGUAGES.english;

/**
 * The letter of each piece type in English SAN: king, queen, rook, bishop, knight. A pawn has
 * none.
 */
export const ENGLISH_PIECE_LETTERS = Object.freeze({
  king: 'K',
  queen: 'Q',
  rook: 'R',
  bishop: 'B',
  knight: 'N',
  pawn: '',
});

/**
 * The letter of each piece type in French SAN: roi, dame, tour, fou, cavalier. A pawn has none.
 */
export const FRENCH_PIECE_LETTERS = Object.freeze({
  king: 'R',
  queen: 'D',
  rook: 'T',
  bishop: 'F',
  knight: 'C',
  pawn: '',
});

/** The piece letters of each language of `SAN_LANGUAGES`. */
export const PIECE_LETTERS_BY_LANGUAGE = Object.freeze({
  [SAN_LANGUAGES.english]: ENGLISH_PIECE_LETTERS,
  [SAN_LANGUAGES.french]: FRENCH_PIECE_LETTERS,
});

/**
 * The SAN of each castling, with the letter O, as `Chessboard#move` reports it: the same in every
 * language.
 */
export const CASTLING_SANS = Object.freeze({
  [SPECIAL_MOVES.kingsideCastling]: 'O-O',
  [SPECIAL_MOVES.queensideCastling]: 'O-O-O',
});

/** The sign written between the piece and the square of a capture, as in `Nxe5`. */
export const CAPTURE_SIGN = 'x';

/** The sign written between the square of a promotion and the new piece, as in `e8=Q`. */
export const PROMOTION_SIGN = '=';

/** The sign written after a move that gives check without mate, as in `Bb5+`. */
export const CHECK_SIGN = '+';

/** The sign written after a move that mates, as in `Rd8#`. */
export const CHECKMATE_SIGN = '#';
