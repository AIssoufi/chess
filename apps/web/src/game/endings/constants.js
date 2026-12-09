import { DRAW_REASONS } from '@chess/rules';
import { AGREED_DRAW_REASON } from '../constants.js';

/**
 * The texts of the end of game card of a draw, in French, the same in every mode: the stalemate
 * names the side that cannot move. A `{name}` placeholder is replaced by its value.
 */
export const DRAW_ENDING_TEXTS = Object.freeze({
  stalemateTitle: 'Pat',
  stalemate: 'Les {side} n’ont plus de coup légal et ne sont pas en échec.',
  drawTitle: 'Nulle',
});

/** How the end of game card explains each draw besides the stalemate, in French. */
export const DRAW_REASON_TEXTS = Object.freeze({
  [DRAW_REASONS.insufficientMaterial]: 'Matériel insuffisant pour mater.',
  [DRAW_REASONS.fiftyMoveRule]: 'Cinquante coups sans prise ni mouvement de pion.',
  [DRAW_REASONS.threefoldRepetition]: 'Position répétée trois fois.',
  [AGREED_DRAW_REASON]: 'Partie nulle d’un commun accord.',
});

/** The number of moves of a turn, one of each side, which the count of a checkmate counts as one. */
export const PLIES_PER_TURN = 2;
