import { SAVED_GAME_KEY } from './constants.js';
import { parseSavedGame, serializeSavedGame } from './utils.js';

/**
 * Reads the moves of the game that `localStorage` keeps, without checking that they are legal.
 *
 * @returns {string[] | null} The moves in UCI, or `null` when nothing readable is kept, and when
 *   the storage is missing or refuses the access, as with blocked cookies.
 */
export function readSavedMoves() {
  try {
    return parseSavedGame(localStorage.getItem(SAVED_GAME_KEY));
  } catch {
    return null;
  }
}

/**
 * Keeps the moves of the game in progress in `localStorage`, in place of those kept before.
 *
 * @param {string[]} moves The moves in UCI, in the order they were played.
 */
export function saveMoves(moves) {
  try {
    localStorage.setItem(SAVED_GAME_KEY, serializeSavedGame(moves));
  } catch {
    // A storage that is full, missing or refused keeps nothing: the game goes on, unsaved.
  }
}

/** Forgets the game that `localStorage` keeps, if any, so that the next visit starts a new one. */
export function clearSavedMoves() {
  try {
    localStorage.removeItem(SAVED_GAME_KEY);
  } catch {
    // A storage that is missing or refused keeps no game to forget.
  }
}
