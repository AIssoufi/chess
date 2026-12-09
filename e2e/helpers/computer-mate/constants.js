import {
  EMPTY_SQUARE_LABEL,
  LABEL_SEPARATOR,
  PIECE_LABELS,
  POSSIBLE_MOVE_LABEL,
} from '../../../apps/web/src/game/labels/constants.js';

/** The color of the player, who lets the computer mate. */
export const PLAYER_COLOR = 'white';

/** The first move of the player, which opens the diagonal from h4 to its king. */
export const OPENING_MOVE = Object.freeze({ from: 'f2', to: 'f3' });

/**
 * The move that leaves the king nothing against a queen or a bishop on h4, played once one of
 * them can reach that square: the fool's mate, which the engine never misses.
 */
export const LAST_MOVE = Object.freeze({ from: 'g2', to: 'g4' });

/** The square where the black queen or a black bishop mates. */
export const MATING_SQUARE = 'h4';

/**
 * Moves of the player that change nothing around its king, tried in order until one is legal:
 * the knight of b1 goes back and forth, then the pawns of the queenside advance.
 */
export const WAITING_MOVES = Object.freeze([
  Object.freeze({ from: 'b1', to: 'a3' }),
  Object.freeze({ from: 'a3', to: 'b1' }),
  Object.freeze({ from: 'a2', to: 'a3' }),
  Object.freeze({ from: 'a3', to: 'a4' }),
  Object.freeze({ from: 'b2', to: 'b3' }),
  Object.freeze({ from: 'b3', to: 'b4' }),
  Object.freeze({ from: 'c2', to: 'c3' }),
  Object.freeze({ from: 'c3', to: 'c4' }),
]);

/** The files of the board, from a to h. */
export const FILES = 'abcdefgh';

/** The name of a square that holds no piece, after its square and the separator. */
export const EMPTY_SQUARE_SUFFIX = `${LABEL_SEPARATOR}${EMPTY_SQUARE_LABEL}`;

/** The end of the name of a square that the selected piece may move to. */
export const TARGET_SUFFIX = `${LABEL_SEPARATOR}${POSSIBLE_MOVE_LABEL}`;

/** The part of the name of a square that holds the black queen. */
export const BLACK_QUEEN_LABEL = `${LABEL_SEPARATOR}${PIECE_LABELS.queen.black}`;

/** The part of the name of a square that holds a black bishop. */
export const BLACK_BISHOP_LABEL = `${LABEL_SEPARATOR}${PIECE_LABELS.bishop.black}`;

/** The name of each white piece, which the name of its square holds. */
export const WHITE_PIECE_LABELS = Object.freeze(
  Object.values(PIECE_LABELS).map((labels) => `${LABEL_SEPARATOR}${labels[PLAYER_COLOR]}`)
);
