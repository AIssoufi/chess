import { DRAW_REASONS } from '@chess/rules';

/** What the local game shows of itself: its name and its time control, in French. */
export const LOCAL_GAME_INFO = Object.freeze({
  title: 'Partie locale',
  timeControl: 'Sans limite',
});

/** The player of each color in a local game, named after their side. */
export const LOCAL_PLAYERS = Object.freeze({
  white: Object.freeze({ name: 'Blancs' }),
  black: Object.freeze({ name: 'Noirs' }),
});

/**
 * The texts of the side panel and of the end of game card of a local game, in French. A `{name}`
 * placeholder is replaced by its value.
 */
export const LOCAL_TEXTS = Object.freeze({
  turn: 'Aux {side} de jouer',
  check: 'votre roi est en échec',
  capture: 'les {side} viennent de prendre en {square}',
  winner: 'Les {side} gagnent',
  checkmate: 'Échec et mat en {count} coups.',
  stalemateTitle: 'Pat',
  stalemate: 'Les {side} n’ont plus de coup légal et ne sont pas en échec.',
  drawTitle: 'Nulle',
});

/** How the end of game card explains each draw besides the stalemate, in French. */
export const LOCAL_DRAW_TEXTS = Object.freeze({
  [DRAW_REASONS.insufficientMaterial]: 'Matériel insuffisant pour mater.',
  [DRAW_REASONS.fiftyMoveRule]: 'Cinquante coups sans prise ni mouvement de pion.',
  [DRAW_REASONS.threefoldRepetition]: 'Position répétée trois fois.',
});

/** The number of moves of a turn, one of each side, which the count of a checkmate counts as one. */
export const PLIES_PER_TURN = 2;
