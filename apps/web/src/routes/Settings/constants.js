import { THEME_PREFERENCES } from '../../settings/constants.js';

/**
 * The ids of the sections of the screen, the targets of the links of its navigation, as the
 * « Paramètres » artboard names them. « Compte » waits for the accounts of phase 3, and the
 * section of the motion takes the id of its title of phase 2 (deviation #338).
 */
export const SECTION_IDS = Object.freeze({
  appearance: 'apparence',
  game: 'jeu',
  motion: 'animations',
});

/**
 * @typedef {object} SettingsSectionEntry
 * @property {string} id The id of the section, the target of its link.
 * @property {string} title Its heading, and the text of its link.
 */

/**
 * The sections of the screen, in order, as the « Paramètres » artboard titles them, but the last
 * one: « Animations » until the first setting of the sound, « Son et animations » then (deviation
 * #338).
 *
 * @type {readonly SettingsSectionEntry[]}
 */
export const SETTINGS_SECTIONS = Object.freeze([
  Object.freeze({ id: SECTION_IDS.appearance, title: 'Apparence' }),
  Object.freeze({ id: SECTION_IDS.game, title: 'Plateau et jeu' }),
  Object.freeze({ id: SECTION_IDS.motion, title: 'Animations' }),
]);

/** What screen readers call the navigation of the sections, as the artboard names it. */
export const SECTIONS_NAV_LABEL = 'Sections';

/** The heading of the theme choice. */
export const THEME_CHOICE_LABEL = 'Thème';

/**
 * The tiles of the theme choice, in order, as the « Paramètres » artboard writes them.
 *
 * @type {readonly { value: import('../../settings/types.js').ThemePreference, label: string }[]}
 */
export const THEME_CHOICES = Object.freeze([
  Object.freeze({ value: THEME_PREFERENCES.dark, label: 'Sombre' }),
  Object.freeze({ value: THEME_PREFERENCES.light, label: 'Clair' }),
  Object.freeze({ value: THEME_PREFERENCES.system, label: 'Système' }),
]);

/**
 * @typedef {object} SwitchText
 * @property {string} label The name of the setting, which also names its switch.
 * @property {string} [hint] The line under it, which describes the switch.
 */

/**
 * The texts of each switch, by setting, as the « Paramètres » artboard writes them on a desktop
 * (deviation #341 for the shorter texts of the mobile artboard).
 *
 * @type {Readonly<Record<string, SwitchText>>}
 */
export const SWITCH_TEXTS = Object.freeze({
  showsCoordinates: Object.freeze({
    label: 'Afficher les coordonnées',
    hint: 'Lettres et chiffres sur les bords du plateau',
  }),
  showsLegalMoves: Object.freeze({ label: 'Montrer les coups possibles' }),
  autoQueen: Object.freeze({
    label: 'Promotion automatique en dame',
    hint: 'Sinon, une fenêtre de choix s’ouvre',
  }),
  flipsBoardInLocalGame: Object.freeze({ label: 'Retourner le plateau en partie locale' }),
  reducesMotion: Object.freeze({
    label: 'Réduire les animations',
    hint: 'Fondus simples, sans particules ni confettis. Activé d’office si votre système le demande.',
  }),
});

/**
 * The hint of « Réduire les animations » while the device asks for reduced motion, which keeps the
 * switch on and disabled: it says why (deviation #339).
 */
export const FORCED_REDUCED_MOTION_HINT =
  'Votre système demande déjà moins d’animations\u00a0: fondus simples, sans particules ni confettis.';

/** The settings of each section that are a switch, in order. */
export const SECTION_SWITCHES = Object.freeze({
  [SECTION_IDS.appearance]: Object.freeze(['showsCoordinates']),
  [SECTION_IDS.game]: Object.freeze(['showsLegalMoves', 'autoQueen', 'flipsBoardInLocalGame']),
  [SECTION_IDS.motion]: Object.freeze(['reducesMotion']),
});

/** The line under the sections, as the « Mobile paramètres » artboard writes it. */
export const SAVED_ON_CHANGE_NOTE = 'Chaque réglage est enregistré dès qu’il change.';

/** How long the warning of a setting that the browser does not keep stays, in milliseconds. */
const NOT_SAVED_TOAST_DURATION_MS = 6000;

/**
 * The toast that follows each change: « Enregistré », as the « Mobile paramètres » artboard
 * shows it, or, when the browser keeps nothing, a warning, which stays 6 seconds, the time to
 * read its longer sentence (deviation #340).
 */
export const SETTINGS_TOASTS = Object.freeze({
  saved: Object.freeze({ message: 'Enregistré', tone: 'ok' }),
  notSaved: Object.freeze({
    message: 'Réglage appliqué, mais votre navigateur ne permet pas de l’enregistrer.',
    tone: 'error',
    durationMs: NOT_SAVED_TOAST_DURATION_MS,
  }),
});

/** The step that each key of a choice group moves the choice by, from the choice made. */
export const CHOICE_KEY_STEPS = Object.freeze({
  ArrowRight: 1,
  ArrowDown: 1,
  ArrowLeft: -1,
  ArrowUp: -1,
});

/** The keys that reach the first and the last choice of a group. */
export const CHOICE_EDGE_KEYS = Object.freeze({ first: 'Home', last: 'End' });

/** The `#` at the start of the fragment of an address. */
export const FRAGMENT_MARK_PATTERN = /^#/;
