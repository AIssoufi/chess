import { NBSP } from '../../labels/constants.js';

/**
 * The texts of a game against the computer, in French, after the "Partie contre l'ordinateur" and
 * "Fins de partie" artboards: the name of the mode, of each player, the side panel, the modal of
 * the resignation and the end of game card. A draw reads as in every mode (`DRAW_ENDING_TEXTS`).
 * The texts of the resignation are provisional (deviation #368). A `{name}` placeholder is
 * replaced by its value.
 */
export const COMPUTER_TEXTS = Object.freeze({
  title: 'Contre l’ordinateur',
  computer: 'Ordinateur',
  player: 'Vous',
  playerTurn: 'À vous de jouer',
  thinking: 'L’ordinateur réfléchit…',
  replied: `l’ordinateur a répondu en {seconds}${NBSP}s`,
  check: 'votre roi est en échec',
  failed: 'L’ordinateur ne répond pas',
  failedDetail: 'rechargez la page pour réessayer',
  win: `Victoire${NBSP}!`,
  winDetail: 'Vous battez le niveau {level} en {count} coups.',
  loss: 'Défaite',
  lossDetail: 'L’ordinateur gagne en {count} coups.',
  resignationNotice: 'L’ordinateur gagne la partie.',
  resignation: 'Vous abandonnez au {move} coup.',
});

/**
 * How many moves « Annuler le coup » takes back against the computer, after the decision on
 * deviation #364: on the player's turn, the last reply of the computer with the move of the player
 * before it, so that the player finds their position again with the move; while the computer
 * thinks, the move of the player alone.
 */
export const UNDONE_MOVE_COUNTS = Object.freeze({
  playerTurn: 2,
  computerTurn: 1,
});

/** The number of milliseconds in a second, to write the time the computer took to answer. */
export const MS_PER_SECOND = 1000;

/** How the time the computer took reads: in seconds, with one decimal, such as `0,6`. */
export const REPLY_TIME_FORMAT = new Intl.NumberFormat('fr-FR', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
