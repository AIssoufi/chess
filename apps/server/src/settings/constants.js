/** The values of a setting that is a switch. */
const SWITCH_VALUES = Object.freeze([true, false]);

/**
 * The settings that an account keeps, each with the values that it may take: those of the app
 * (`apps/web/src/settings/constants.js`), which `test/settings/rules.test.js` compares.
 *
 * @type {Readonly<Record<string, readonly (string | boolean)[]>>}
 */
export const SETTING_VALUES = Object.freeze({
  theme: Object.freeze(['dark', 'light', 'system']),
  showsCoordinates: SWITCH_VALUES,
  showsLegalMoves: SWITCH_VALUES,
  autoQueen: SWITCH_VALUES,
  flipsBoardInLocalGame: SWITCH_VALUES,
  reducesMotion: SWITCH_VALUES,
});

/** The codes of the errors of the settings, which `PATCH /api/me` answers with. */
export const SETTINGS_ERROR_CODES = Object.freeze({ invalid: 'INVALID_SETTINGS' });
