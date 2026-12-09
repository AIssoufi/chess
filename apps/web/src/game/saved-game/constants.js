/**
 * The `localStorage` key of the local game in progress: the key of the former page, so that a
 * game started there goes on here now that the app replaces it.
 */
export const SAVED_GAME_KEY = 'ec-game';

/**
 * The version of the format of the saved game, the one of the former page. A saved game of
 * another version reads as unreadable, so a change of the format bumps it rather than misreading
 * the games kept before.
 */
export const SAVED_GAME_VERSION = 1;
