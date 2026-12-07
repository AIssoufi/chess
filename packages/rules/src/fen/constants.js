import { getCastlingRightKey } from '../castling/utils.js';
import { SPECIAL_MOVES } from '../moves/constants.js';

/** The starting position, with its halfmove clock and move number. */
export const STARTING_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

/** The fewest fields of a FEN: placement, side to move, castling rights and en passant. */
export const MIN_FIELD_COUNT = 4;

/** The most fields of a FEN: the four others, then the halfmove clock and the move number. */
export const MAX_FIELD_COUNT = 6;

/** The spaces between the fields of a FEN. */
export const FIELD_SEPARATOR_PATTERN = /\s+/;

/** The space that the writer puts between the fields of a FEN. */
export const FIELD_SEPARATOR = ' ';

/** What separates the ranks of the placement field, rank 8 first. */
export const RANK_SEPARATOR = '/';

/** The ranks no pawn can stand on: the promotion rank of each color is behind the other's pawns. */
export const PAWNLESS_RANKS = Object.freeze([1, 8]);

/** The FEN value of an empty castling or en passant field. */
export const EMPTY_FIELD = '-';

/** The run of empty squares that a FEN rank writes as one digit. */
export const EMPTY_SQUARES_PATTERN = /^[1-8]$/;

/** An empty square, which the writer puts as a run of one before it adds up the runs. */
export const EMPTY_SQUARE = '1';

/** The runs of empty squares next to each other on a rank that the writer adds up. */
export const EMPTY_SQUARE_RUN_PATTERN = /1+/g;

/** The castling field: `-`, or the rights in the order `KQkq`. */
export const CASTLING_PATTERN = /^(?:-|K?Q?k?q?)$/;

/** The piece type of each FEN letter, in lowercase; an uppercase letter is a white piece. */
export const PIECE_TYPES = Object.freeze({
  k: 'king',
  q: 'queen',
  r: 'rook',
  b: 'bishop',
  n: 'knight',
  p: 'pawn',
});

/** The lowercase FEN letter of each piece type: `PIECE_TYPES` the other way round. */
export const PIECE_LETTERS = Object.freeze(
  Object.fromEntries(Object.entries(PIECE_TYPES).map(([letter, type]) => [type, letter]))
);

/** The color to move of each value of the FEN side field. */
export const SIDES = Object.freeze({ w: 'white', b: 'black' });

/** The value of the FEN side field for each color to move: `SIDES` the other way round. */
export const SIDE_LETTERS = Object.freeze(
  Object.fromEntries(Object.entries(SIDES).map(([letter, color]) => [color, letter]))
);

/** The piece types that a castling right leaves unmoved. */
export const CASTLING_PIECE_TYPES = Object.freeze(['king', 'rook']);

/** The king and the rook that each castling right leaves unmoved. */
export const CASTLING_RIGHTS = Object.freeze({
  K: { color: 'white', kingSquare: 'e1', rookSquare: 'h1' },
  Q: { color: 'white', kingSquare: 'e1', rookSquare: 'a1' },
  k: { color: 'black', kingSquare: 'e8', rookSquare: 'h8' },
  q: { color: 'black', kingSquare: 'e8', rookSquare: 'a8' },
});

/**
 * The FEN letter of each castling right that `getCastlingRights` lists. It lists them white first
 * and kingside first, the `KQkq` order of the castling field.
 */
export const CASTLING_RIGHT_LETTERS = Object.freeze({
  [getCastlingRightKey({ color: 'white', specialMove: SPECIAL_MOVES.kingsideCastling })]: 'K',
  [getCastlingRightKey({ color: 'white', specialMove: SPECIAL_MOVES.queensideCastling })]: 'Q',
  [getCastlingRightKey({ color: 'black', specialMove: SPECIAL_MOVES.kingsideCastling })]: 'k',
  [getCastlingRightKey({ color: 'black', specialMove: SPECIAL_MOVES.queensideCastling })]: 'q',
});

/** The rank of the en passant target square when each color is to move. */
export const EN_PASSANT_RANKS = Object.freeze({ white: '6', black: '3' });

/**
 * The two move counters that end a FEN, in the order of their fields: the name of each in the
 * error messages, the digits it accepts, without a leading zero, and its value when the FEN
 * leaves it out.
 */
export const MOVE_COUNTERS = Object.freeze({
  halfMoveClock: Object.freeze({
    name: 'halfmove clock',
    pattern: /^(?:0|[1-9]\d*)$/,
    defaultValue: 0,
  }),
  fullMoveNumber: Object.freeze({
    name: 'fullmove number',
    pattern: /^[1-9]\d*$/,
    defaultValue: 1,
  }),
});
