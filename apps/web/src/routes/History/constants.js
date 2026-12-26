import { GAME_MODES, GAMES_PER_PAGE } from '../../history/constants.js';

/** The texts of the history of the games, after its artboards and the notes of #496. */
export const HISTORY_TEXTS = Object.freeze({
  /** How many games the account holds, under the heading. */
  oneGame: '1\u00a0partie',
  manyGames: '{count}\u00a0parties',
  /** What a screen reader reads while the games are on their way. */
  loading: 'Chargement de vos parties…',
  /** The button that reads the history again after an error. */
  retry: 'Réessayer',
  /** The state without any game; its sentence waits for the designer (deviation of #496). */
  emptyTitle: 'Votre première partie vous attend',
  emptyText:
    'Les parties que vous terminez, sur un écran ou contre l’ordinateur, s’afficheront ici.',
  play: 'Jouer maintenant',
  /** The pages of a computer. */
  page: 'Page {page} sur {count}',
  previous: 'Précédent',
  next: 'Suivant',
  /** The list of a phone, which grows. */
  shown: '{shown} sur {total}',
  showMore: `Afficher ${GAMES_PER_PAGE} parties de plus`,
});

/** The headers of the columns of the table, in order. */
export const COLUMN_LABELS = Object.freeze({
  result: 'Résultat',
  opponent: 'Adversaire',
  mode: 'Mode',
  ending: 'Fin',
  date: 'Date',
});

/** Who a game was played against, by mode; the level of the computer follows its name. */
export const OPPONENT_LABELS = Object.freeze({
  [GAME_MODES.local]: 'Joueur local',
  [GAME_MODES.computer]: 'Ordinateur',
});

/** The level of the computer, after its name. */
export const LEVEL_TEXT = 'niv.\u00a0{level}';

/** The name of each mode. */
export const MODE_LABELS = Object.freeze({
  [GAME_MODES.local]: 'Local',
  [GAME_MODES.computer]: 'Ordinateur',
});

/** How each game ended, by the ending that the API gives. */
export const ENDING_LABELS = Object.freeze({
  checkmate: 'Mat',
  resignation: 'Abandon',
  stalemate: 'Pat',
  'threefold-repetition': 'Répétition',
  agreement: 'Accord',
  'fifty-move-rule': '50\u00a0coups',
  'insufficient-material': 'Matériel insuffisant',
});

/**
 * The results that a row can show: those of the player against the computer, and the side that won
 * on one screen, where the account played both.
 */
export const RESULTS = Object.freeze({
  win: 'win',
  loss: 'loss',
  draw: 'draw',
  whiteWins: 'whiteWins',
  blackWins: 'blackWins',
});

/** The name of each result. */
export const RESULT_LABELS = Object.freeze({
  [RESULTS.win]: 'Victoire',
  [RESULTS.loss]: 'Défaite',
  [RESULTS.draw]: 'Nulle',
  [RESULTS.whiteWins]: 'Blancs gagnent',
  [RESULTS.blackWins]: 'Noirs gagnent',
});

/** The result of the API that names no winner. */
export const DRAW_RESULT = 'draw';

/** What separates the parts of the second line of a game on a phone. */
export const DETAIL_SEPARATOR = ' · ';

/** The names of the two last days, which replace their dates. */
export const DAY_LABELS = Object.freeze({ today: 'Aujourd’hui', yesterday: 'Hier' });

/** The date of a game of this year, such as « 3 déc. », in the time zone of the device. */
export const DAY_FORMAT = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' });

/** The date of a game of another year, such as « 3 déc. 2025 ». */
export const DAY_AND_YEAR_FORMAT = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

/** How long the screen waits before it shows a skeleton, in milliseconds, as the mockup says. */
export const SKELETON_DELAY_MS = 200;
