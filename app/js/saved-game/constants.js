/**
 * The `localStorage` key of the game in progress, under the `ec-` prefix that the redesign gives
 * its own keys, such as `ec-theme` for the theme.
 */
export const SAVED_GAME_KEY = 'ec-game';

/**
 * The version of the format of the saved game. A saved game of another version reads as
 * unreadable, so a change of the format bumps it rather than misreading the games kept before.
 */
export const SAVED_GAME_VERSION = 1;
