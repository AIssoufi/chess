import { SAVED_GAME_KEY } from './constants.js';
import { parseSavedGame, serializeSavedGame } from './utils.js';

/**
 * Reads the game that `localStorage` keeps, without checking that its moves are legal.
 *
 * @returns {import('./utils.js').SavedGame | null} The game, or `null` when nothing readable is
 *   kept, and when the storage is missing or refuses the access, as with blocked cookies.
 */
export function readSavedGame() {
  try {
    return parseSavedGame(localStorage.getItem(SAVED_GAME_KEY));
  } catch {
    return null;
  }
}

/**
 * Keeps the game in progress, the draw its players agreed to or the resignation of the side to
 * play in `localStorage`, in place of the game kept before.
 *
 * @param {object} params
 * @param {string} [params.id] The id of the game.
 * @param {string[]} params.moves The moves in UCI, in the order they were played.
 * @param {boolean} [params.isDrawAgreed] Whether the players agreed to a draw.
 * @param {boolean} [params.isResigned] Whether the side to play resigned.
 */
export function saveGame({ id, moves, isDrawAgreed = false, isResigned = false }) {
  try {
    localStorage.setItem(
      SAVED_GAME_KEY,
      serializeSavedGame({ id, moves, isDrawAgreed, isResigned })
    );
  } catch {
    // A storage that is full, missing or refused keeps nothing: the game goes on, unsaved.
  }
}

/** Forgets the game that `localStorage` keeps, if any, so that the next visit starts a new one. */
export function clearSavedGame() {
  try {
    localStorage.removeItem(SAVED_GAME_KEY);
  } catch {
    // A storage that is missing or refused keeps no game to forget.
  }
}
