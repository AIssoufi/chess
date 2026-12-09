import { NBSP } from '../../game/labels/constants.js';

/** What choosing a square of the board does, as `getSquareAction` tells it. */
export const SQUARE_ACTIONS = Object.freeze({
  move: 'move',
  select: 'select',
  clear: 'clear',
  none: 'none',
});

/** What screen readers call the column of the board and its player strips. */
export const BOARD_SECTION_LABEL = 'Plateau';

/** What separates the parts of a caption, such as `Partie locale · Sans limite`. */
export const CAPTION_SEPARATOR = ' · ';

/**
 * The names of the actions of a game, in French, as the "Partie locale" artboard writes them: in
 * the side panel of a desktop, and in the panel and the action bar of a phone.
 */
export const GAME_ACTION_TEXTS = Object.freeze({
  newGame: 'Nouvelle partie',
  flip: 'Retourner le plateau',
  undo: 'Annuler le coup',
  declareDraw: 'Déclarer nulle',
  resign: 'Abandonner',
});

/** The modals that the actions of a game in progress open to confirm them. */
export const GAME_MODALS = Object.freeze({
  draw: 'draw',
  resignation: 'resignation',
});

/**
 * The texts of the modal of a draw that the players at the screen declare, which only the local
 * game offers, in French, as the "Modales de partie" artboard writes them.
 */
export const DRAW_MODAL_TEXTS = Object.freeze({
  title: `Déclarer la partie nulle${NBSP}?`,
  text:
    `En partie locale, les deux joueurs sont d’accord${NBSP}: ` +
    'la partie s’arrête sur une nulle.',
  cancel: 'Annuler',
  confirm: 'Déclarer nulle',
});

/**
 * The texts of the modal of a resignation, in French, after the "Modales de partie" artboard
 * and the decision on deviation #359, provisional (deviation #368); the sentence that says the
 * consequence comes from the game, which knows who gives up.
 */
export const RESIGNATION_MODAL_TEXTS = Object.freeze({
  title: `Abandonner la partie${NBSP}?`,
  cancel: 'Continuer',
  confirm: 'Abandonner',
});

/** The media query of the layout of a phone, under the 720 px of the mobile artboards. */
export const PHONE_LAYOUT_QUERY = '(width < 720px)';

/** The moves the board shows for the selected piece when the setting of the moves is off. */
export const NO_TARGETS = Object.freeze([]);

/**
 * The piece that a pawn becomes on its last rank, without asking, when the setting « Promotion
 * automatique en dame » is on.
 */
export const AUTO_PROMOTION_TYPE = 'queen';

/** The side at the bottom of the board when the game names no side of its own. */
export const DEFAULT_PERSPECTIVE = 'white';
