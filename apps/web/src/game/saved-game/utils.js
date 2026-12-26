import { isGameId } from '../game-id/utils.js';
import { SAVED_GAME_VERSION } from './constants.js';

/**
 * Tells whether a value is a list of strings, as the moves of a saved game must be.
 *
 * @param {unknown} value The value to check.
 * @returns {boolean} `true` for an array whose entries are all strings, an empty one included.
 */
export function isStringList(value) {
  return Array.isArray(value) && value.every((entry) => typeof entry === 'string');
}

/**
 * Reads a JSON text without throwing.
 *
 * @param {string} text The text to read.
 * @returns {unknown} The value of the text, or `undefined` when it is not JSON.
 */
export function parseJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

/**
 * @typedef {object} SavedGame
 * @property {string} [id] The id of the game, absent from a game kept before the games had one.
 * @property {string[]} moves The moves in UCI, in the order they were played.
 * @property {boolean} isDrawAgreed Whether the players agreed to a draw, which ended the game.
 * @property {boolean} isResigned Whether the side to play resigned, which ended the game.
 */

/**
 * Writes a game as the text that `localStorage` keeps, in the format of the former page: JSON
 * that holds the version of the format and the moves in UCI, in the order they were played. A
 * draw that the players agreed to adds `"isDrawAgreed":true`, the resignation of the side to play
 * `"isResigned":true` and the id of the game `"id"`: the former page left them aside, so that the
 * format keeps its version.
 *
 * @param {object} [params]
 * @param {unknown} [params.id] The id of the game; only the id of a game writes it.
 * @param {unknown} [params.moves] The moves in UCI. A value that is not a list of strings is
 *   written as a game without moves.
 * @param {unknown} [params.isDrawAgreed] Whether the players agreed to a draw; only `true` writes
 *   it.
 * @param {unknown} [params.isResigned] Whether the side to play resigned; only `true` writes it.
 * @returns {string} The text to keep.
 * @example
 * serializeSavedGame({ moves: ['e2e4'] }); // '{"version":1,"moves":["e2e4"]}'
 * serializeSavedGame({ moves: ['e2e4'], isDrawAgreed: true });
 * // '{"version":1,"moves":["e2e4"],"isDrawAgreed":true}'
 * serializeSavedGame({ moves: ['e2e4'], isResigned: true });
 * // '{"version":1,"moves":["e2e4"],"isResigned":true}'
 */
export function serializeSavedGame({ id, moves, isDrawAgreed, isResigned } = {}) {
  const savedMoves = isStringList(moves) ? moves : [];
  const savedGame = { version: SAVED_GAME_VERSION, moves: savedMoves };
  if (isDrawAgreed === true) savedGame.isDrawAgreed = true;
  if (isResigned === true) savedGame.isResigned = true;
  if (isGameId(id)) savedGame.id = id;
  return JSON.stringify(savedGame);
}

/**
 * Reads the text that `serializeSavedGame` wrote back into the game. It checks the format only,
 * not whether the moves are legal.
 *
 * @param {unknown} text The text kept in `localStorage`, `null` when nothing is kept there.
 * @returns {SavedGame | null} The game, or `null` for a value that is not a string, a text that
 *   is not JSON, a format of another version, and moves that are not a list of strings. A draw
 *   or a resignation flag that is not `true`, or none, as the former page wrote, reads as a
 *   game going on, and an id that is not one as no id.
 * @example
 * parseSavedGame('{"version":1,"moves":["e2e4"]}');
 * // { moves: ['e2e4'], isDrawAgreed: false, isResigned: false }
 * parseSavedGame('{"version":1,"moves":"e2e4"}'); // null
 */
export function parseSavedGame(text) {
  if (typeof text !== 'string') return null;
  const savedGame = parseJson(text);
  const isCurrentVersion = savedGame?.version === SAVED_GAME_VERSION;
  const isReadable = isCurrentVersion && isStringList(savedGame.moves);
  if (!isReadable) return null;
  return {
    id: isGameId(savedGame.id) ? savedGame.id : undefined,
    moves: savedGame.moves,
    isDrawAgreed: savedGame.isDrawAgreed === true,
    isResigned: savedGame.isResigned === true,
  };
}
