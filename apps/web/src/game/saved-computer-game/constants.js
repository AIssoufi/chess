/**
 * The `localStorage` key of the last game against the computer, apart from the one of the local
 * game, so that neither game ever takes the place of the other.
 */
export const SAVED_COMPUTER_GAME_KEY = 'ec-computer-game';

/**
 * The version of the format of the saved game against the computer. A saved game of another
 * version reads as unreadable, so a change of the format that an older reader would misread
 * bumps it; a field that it may leave aside, such as an identifier of the game, does not.
 */
export const SAVED_COMPUTER_GAME_VERSION = 1;
