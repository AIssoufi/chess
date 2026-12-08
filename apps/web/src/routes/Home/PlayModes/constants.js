import { ROUTE_PATHS } from '../../constants.js';
import { ACTION_VARIANTS } from '../constants.js';

/**
 * @typedef {object} PlayMode
 * @property {string} id A key of the mode, unique in the list.
 * @property {string} pieceType The piece whose glyph stands for the mode.
 * @property {string} tag What the pill of the card says.
 * @property {string} title The name of the mode.
 * @property {string} text What the card says of the mode on a wide screen.
 * @property {string} shortText What it says under 720 px, after "Mobile accueil".
 * @property {readonly string[]} points What the mode offers, listed on a wide screen only.
 * @property {{ label: string, to?: string, variant: string }} action The button of the card: its
 *   path, missing while its screen waits for a later phase.
 */

/**
 * The three ways to play of the home, with the copy of the "Accueil" and "Mobile accueil"
 * artboards. The local game and the game against the computer lead to their routes; the online
 * mode waits for the lobby of phase 4.
 *
 * @type {readonly PlayMode[]}
 */
export const PLAY_MODES = Object.freeze([
  {
    id: 'local',
    pieceType: 'king',
    tag: 'Hors ligne',
    title: 'Même écran',
    text: 'Deux joueurs, un seul appareil. Idéal à la maison ou en classe.',
    shortText: 'Deux joueurs, un seul appareil.',
    points: Object.freeze([
      'Plateau retourné à chaque tour (option)',
      'Pendule partagée',
      'Fonctionne sans internet',
    ]),
    action: Object.freeze({
      label: 'Lancer une partie locale',
      to: ROUTE_PATHS.localGame,
      variant: ACTION_VARIANTS.secondary,
    }),
  },
  {
    id: 'online',
    pieceType: 'knight',
    tag: 'Classée ou amicale',
    title: 'En ligne',
    text: 'Défiez un ami par lien ou entrez dans le salon pour trouver un adversaire.',
    shortText: 'Un ami par lien, ou le salon pour trouver un adversaire.',
    points: Object.freeze([
      'Lien d’invitation à partager',
      'Salon des joueurs connectés',
      'Spectateurs et commentaires en direct',
    ]),
    action: Object.freeze({ label: 'Ouvrir le salon', variant: ACTION_VARIANTS.primary }),
  },
  {
    id: 'computer',
    pieceType: 'queen',
    tag: '8 niveaux',
    title: 'Contre l’ordinateur',
    text: 'Un adversaire qui s’adapte, du débutant au grand maître.',
    shortText: 'Du débutant au grand maître, avec indices.',
    points: Object.freeze([
      'Indices et coups annulables',
      'Barre d’évaluation (option)',
      'Analyse en fin de partie',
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
