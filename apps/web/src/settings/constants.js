import { THEME_STORAGE_KEY, THEMES } from '../design-system/theme/constants.js';

/**
 * The themes a player may choose on the settings screen: one of the two themes, or the one of the
 * device, which the page then follows as it changes.
 */
export const THEME_PREFERENCES = Object.freeze({ ...THEMES, system: 'system' });

/**
 * The `localStorage` key of the settings of the visitor but the theme, which stays under the key
 * that the design system names for it, `ec-theme`.
 */
export const SETTINGS_STORAGE_KEY = 'ec-settings';

/**
 * The version of the shape of the object kept under `SETTINGS_STORAGE_KEY`, written with it, so
 * that a later shape can tell this one apart. A kept object of any version is read field by field.
 */
export const SETTINGS_VERSION = 1;

/**
 * The settings of a first visit, as the « Paramètres » artboard shows them on: the theme of the
 * device, the coordinates and the moves of the selected piece shown, the choice of the new piece
 * of a pawn, a board that stays on the side of White, and every effect.
 *
 * @type {Readonly<import('./types.js').Settings>}
 */
export const DEFAULT_SETTINGS = Object.freeze({
  theme: THEME_PREFERENCES.system,
  showsCoordinates: true,
  showsLegalMoves: true,
  autoQueen: false,
  flipsBoardInLocalGame: false,
  reducesMotion: false,
});

/** The settings that are on or off, which the object of `SETTINGS_STORAGE_KEY` keeps. */
export const SWITCH_SETTING_KEYS = Object.freeze([
  'showsCoordinates',
  'showsLegalMoves',
  'autoQueen',
  'flipsBoardInLocalGame',
  'reducesMotion',
]);

/** The keys of `localStorage` whose change in another tab changes the settings of this one. */
export const WATCHED_STORAGE_KEYS = Object.freeze([SETTINGS_STORAGE_KEY, THEME_STORAGE_KEY]);
