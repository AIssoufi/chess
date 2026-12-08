import { SAVED_GAME_VERSION } from './constants.js';

/**
 * Tells whether a value is a list of strings, as the moves of a saved game must be.
 *
 * @param {unknown} value The value to check.
 * @returns {boolean} `true` for an array whose entries are all strings, an empty one included.
 */
function isStringList(value) {
  return Array.isArray(value) && value.every((entry) => typeof entry === 'string');
}

/**
 * Reads a JSON text without throwing.
 *
 * @param {string} text The text to read.
 * @returns {unknown} The value of the text, or `undefined` when it is not JSON.
 */
function parseJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

/**
 * Writes the moves of a game as the text that `localStorage` keeps, in the format of the current
 * page: JSON that holds the version of the format and the moves in UCI, in the order they were
 * played.
 *
 * @param {unknown} moves The moves in UCI. A value that is not a list of strings is written as a
 *   game without moves.
 * @returns {string} The text to keep.
 * @example
 * serializeSavedGame(['e2e4']); // '{"version":1,"moves":["e2e4"]}'
 */
export function serializeSavedGame(moves) {
  const savedMoves = isStringList(moves) ? moves : [];
  return JSON.stringify({ version: SAVED_GAME_VERSION, moves: savedMoves });
}

/**
 * Reads the text that `serializeSavedGame` wrote back into the moves of the game. It checks the
 * format only, not whether the moves are legal.
 *
 * @param {unknown} text The text kept in `localStorage`, `null` when nothing is kept there.
 * @returns {string[] | null} The moves in UCI, or `null` for a value that is not a string, a text
 *   that is not JSON, a format of another version, and moves that are not a list of strings.
 * @example
 * parseSavedGame('{"version":1,"moves":["e2e4"]}'); // ['e2e4']
 * parseSavedGame('{"version":1,"moves":"e2e4"}'); // null
 */
export function parseSavedGame(text) {
  if (typeof text !== 'string') return null;
  const savedGame = parseJson(text);
  const isCurrentVersion = savedGame?.version === SAVED_GAME_VERSION;
  const isReadable = isCurrentVersion && isStringList(savedGame.moves);
  return isReadable ? savedGame.moves : null;
}
