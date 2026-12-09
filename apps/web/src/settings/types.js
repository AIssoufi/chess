/**
 * The types of the settings of the app, which the settings module reads, checks and keeps, and
 * which the screens read through `useSettings`.
 */

/**
 * @typedef {'dark' | 'light' | 'system'} ThemePreference The theme that the player chose: one of
 *   the two themes, or `'system'` to follow the device.
 */

/**
 * @typedef {object} Settings
 * @property {ThemePreference} theme The theme that the player chose.
 * @property {boolean} showsCoordinates Whether the board shows its file letters and rank numbers.
 * @property {boolean} showsLegalMoves Whether the board shows the moves of the selected piece.
 * @property {boolean} autoQueen Whether a pawn on its last rank becomes a queen without asking.
 * @property {boolean} flipsBoardInLocalGame Whether the board of the local game turns to the side
 *   to play at each move.
 * @property {boolean} reducesMotion Whether every effect becomes a fade, whatever the device asks.
 */

/**
 * @typedef {object} DevicePreferences
 * @property {'dark' | 'light'} theme The theme that the device asks for.
 * @property {boolean} reducesMotion Whether the device asks for reduced motion.
 */

/**
 * @typedef {object} SettingsState
 * @property {Readonly<Settings>} settings The settings of the player.
 * @property {Readonly<DevicePreferences>} device What the device asks for, which the theme
 *   `'system'` and the reduced motion follow.
 */

export {};
