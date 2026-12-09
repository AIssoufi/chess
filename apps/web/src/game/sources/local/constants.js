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
 * The texts of the side panel, of the modal of the resignation and of the end of game card of a
 * local game, in French; a draw reads as in every mode (`DRAW_ENDING_TEXTS`). The texts of the
 * resignation are provisional, after the decision on deviation #359 (deviation #368). A `{name}`
 * placeholder is replaced by its value.
 */
export const LOCAL_TEXTS = Object.freeze({
  turn: 'Aux {side} de jouer',
  check: 'le {king} est en échec',
  capture: 'les {side} viennent de prendre en {square}',
  winner: 'Les {side} gagnent',
  checkmate: 'Échec et mat en {count} coups.',
  resignationNotice: 'Les {side} abandonnent et les {winner} gagnent la partie.',
  resignation: 'Les {side} abandonnent au {move} coup.',
});
