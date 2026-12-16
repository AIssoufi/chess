import { PROMOTION_LABELS } from '../../../apps/web/src/components/PromotionChooser/constants.js';
import {
  LABEL_SEPARATOR,
  PIECE_LABELS,
  POSSIBLE_MOVE_LABEL,
  SELECTED_LABEL,
} from '../../../apps/web/src/game/labels/constants.js';

/** The color of the player, who lets the computer mate. */
export const PLAYER_COLOR = 'white';

/**
 * The first moves of the player, those of the fool's mate: they open the diagonal from h4 to its
 * king and take the g pawn off it, so that a black queen or bishop reaching h4 mates at once, which
 * the engine never misses. Pushing the g pawn only once a black piece could reach h4 gave the
 * engine no reason to bring one there: some games went on for twenty moves, past the waiting
 * moves (#479).
 */
export const OPENING_MOVES = Object.freeze([
  Object.freeze({ from: 'f2', to: 'f3' }),
  Object.freeze({ from: 'g2', to: 'g4' }),
]);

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

/** The moves of the player, in the order it tries them: those of the fool's mate, then waiting. */
export const PLAYER_MOVES = Object.freeze([...OPENING_MOVES, ...WAITING_MOVES]);

/** The end of the name of a square that the selected piece may move to. */
export const TARGET_SUFFIX = `${LABEL_SEPARATOR}${POSSIBLE_MOVE_LABEL}`;

/** The part of the name of a square whose piece is selected. */
export const SELECTED_SUFFIX = `${LABEL_SEPARATOR}${SELECTED_LABEL}`;

/** The part of the name of a square that holds a pawn of the player. */
export const PLAYER_PAWN_LABEL = `${LABEL_SEPARATOR}${PIECE_LABELS.pawn[PLAYER_COLOR]}`;

/** The rank where a pawn of the player promotes. */
export const PROMOTION_RANK = '8';

/** The piece that a pawn of the player becomes on its last rank: the choice preselected. */
export const PROMOTION_CHOICE = PROMOTION_LABELS.queen;

/** The name of each white piece, which the name of its square holds. */
export const WHITE_PIECE_LABELS = Object.freeze(
  Object.values(PIECE_LABELS).map((labels) => `${LABEL_SEPARATOR}${labels[PLAYER_COLOR]}`)
);
