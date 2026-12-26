import { SAVED_COMPUTER_GAME_KEY } from './constants.js';
import { parseSavedComputerGame, serializeSavedComputerGame } from './utils.js';

/**
 * Reads the text that `localStorage` keeps for the game against the computer.
 *
 * @returns {string | null} The text, or `null` when nothing is kept, and when the storage is
 *   missing or refuses the access, as with blocked cookies.
 */
function readText() {
  try {
    return localStorage.getItem(SAVED_COMPUTER_GAME_KEY);
  } catch {
    return null;
  }
}

/**
 * Tells whether `localStorage` keeps something for the game against the computer, even a text that
 * reads as no game: that visitor had a game, unlike one who never started any.
 *
 * @returns {boolean} Whether something is kept.
 */
export function hasSavedComputerGame() {
  return readText() !== null;
}

/**
 * Reads the game against the computer that `localStorage` keeps, without checking that its moves
 * are legal.
 *
 * @returns {import('./utils.js').SavedComputerGame | null} The game, or `null` when nothing
 *   readable is kept.
 */
export function readSavedComputerGame() {
  return parseSavedComputerGame(readText());
}

/**
 * Keeps the game against the computer in `localStorage`, in place of the one kept before.
 *
 * @param {object} params
 * @param {string} [params.id] The id of the game.
 * @param {number} params.level The level of the computer.
 * @param {'white' | 'black'} params.playerColor The side of the player.
 * @param {string[]} params.moves The moves in UCI, in the order they were played.
 * @param {boolean} [params.isResigned] Whether the player resigned.
 */
export function saveComputerGame({ id, level, playerColor, moves, isResigned = false }) {
  try {
    localStorage.setItem(
      SAVED_COMPUTER_GAME_KEY,
      serializeSavedComputerGame({ id, level, playerColor, moves, isResigned })
    );
  } catch {
    // A storage that is full, missing or refused keeps nothing: the game goes on, unsaved.
  }
}

/** Forgets the game against the computer that `localStorage` keeps, if any. */
export function clearSavedComputerGame() {
  try {
    localStorage.removeItem(SAVED_COMPUTER_GAME_KEY);
  } catch {
    // A storage that is missing or refused keeps no game to forget.
  }
}
