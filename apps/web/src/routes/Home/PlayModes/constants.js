import { ROUTE_PATHS } from '../../constants.js';
import { ACTION_VARIANTS } from '../constants.js';

/** The `id` of the game against the computer among the ways to play. */
export const COMPUTER_MODE_ID = 'computer';

/**
 * @typedef {object} PlayMode
 * @property {string} id A key of the mode, unique in the list.
 * @property {string} pieceType The piece whose glyph stands for the mode.
 * @property {string} tag What the pill of the card says.
 * @property {string} title The name of the mode.
 * @property {string} text What the card says of the mode on a wide screen.
 * @property {string} shortText What it says under 720 px, after "Mobile accueil".
 * @property {readonly string[]} points What the mode offers, listed on a wide screen only.
 * @property {{ label: string, to: string, variant: string }} action The button of the card and
 *   the path of the screen it opens.
 */

/**
 * The ways to play of the home, with the copy of the "Accueil" and "Mobile accueil" artboards:
 * the local game and the game against the computer, each leading to its route. The online mode of
 * the artboards comes back with the lobby of phase 4, as the designer decided in #301. The copy
 * promises only what works (#343): each text of the artboards that names a feature still to build
 * comes back with it, the clock, the offline play, the hints, the undo, the evaluation bar and the
 * analysis.
 *
 * @type {readonly PlayMode[]}
 */
export const PLAY_MODES = Object.freeze([
  {
    id: 'local',
    pieceType: 'king',
    tag: 'À deux',
    title: 'Même écran',
    text: 'Deux joueurs, un seul appareil. Idéal à la maison ou en classe.',
    shortText: 'Deux joueurs, un seul appareil.',
    points: Object.freeze([
      'Plateau retourné à chaque tour (option)',
      'Sans limite de temps',
      'Aucun compte nécessaire',
    ]),
    action: Object.freeze({
      label: 'Lancer une partie locale',
      to: ROUTE_PATHS.localGame,
      variant: ACTION_VARIANTS.secondary,
    }),
  },
  {
    id: COMPUTER_MODE_ID,
    pieceType: 'queen',
    tag: '8 niveaux',
    title: 'Contre l’ordinateur',
    text: 'Un adversaire qui s’adapte, du débutant au grand maître.',
    shortText: 'Du débutant au grand maître.',
    points: Object.freeze([
      'Blancs, noirs ou au hasard',
      'Huit niveaux de difficulté',
      'Aucun compte nécessaire',
    ]),
    action: Object.freeze({
      label: 'Défier l’ordinateur',
      to: ROUTE_PATHS.computerSettings,
      variant: ACTION_VARIANTS.secondary,
    }),
  },
]);

/** The side of the check mark of a point, in pixels: a small icon of the design system. */
export const CHECK_ICON_SIZE_PX = 16;

/** The stroke of a small icon of the design system, in units of its 24-unit view box. */
export const SMALL_ICON_STROKE_WIDTH = 2.2;
