import { isColor } from '@chess/rules';
import { isGameId } from '../game-id/utils.js';
import { isComputerLevel } from '../levels/utils.js';
import { isStringList, parseJson } from '../saved-game/utils.js';
import { SAVED_COMPUTER_GAME_VERSION } from './constants.js';

/**
 * @typedef {object} SavedComputerGame
 * @property {string} [id] The id of the game, absent from a game kept before the games had one.
 * @property {number} level The level of the computer, from 1 to 8.
 * @property {'white' | 'black'} playerColor The side of the player.
 * @property {string[]} moves The moves in UCI, in the order they were played.
 * @property {boolean} isResigned Whether the player resigned, which ended the game.
 */

/**
 * Writes a game against the computer as the text that `localStorage` keeps: JSON that holds the
 * version of the format, the level, the side of the player and the moves in UCI. The resignation
 * of the player, who alone may resign, adds `"isResigned":true`, and the id of the game `"id"`.
 *
 * @param {object} params
 * @param {string} [params.id] The id of the game; only the id of a game writes it.
 * @param {number} params.level The level of the computer.
 * @param {'white' | 'black'} params.playerColor The side of the player.
 * @param {string[]} params.moves The moves in UCI, in the order they were played.
 * @param {boolean} [params.isResigned] Whether the player resigned.
 * @returns {string} The text to keep.
 * @example
 * serializeSavedComputerGame({ level: 4, playerColor: 'white', moves: ['e2e4'] });
 * // '{"version":1,"level":4,"playerColor":"white","moves":["e2e4"]}'
 */
export function serializeSavedComputerGame({ id, level, playerColor, moves, isResigned = false }) {
  const savedGame = { version: SAVED_COMPUTER_GAME_VERSION, level, playerColor, moves };
  if (isResigned) savedGame.isResigned = true;
  if (isGameId(id)) savedGame.id = id;
  return JSON.stringify(savedGame);
}

/**
 * Reads the text that `serializeSavedComputerGame` wrote back into the game. It checks the format
 * only, not whether the moves are legal, and leaves aside the fields it does not know and
 * an id that is not one.
 *
 * @param {unknown} text The text kept in `localStorage`, `null` when nothing is kept there.
 * @returns {SavedComputerGame | null} The game, or `null` for a value that is not a string, a text
 *   that is not JSON, a format of another version, a level outside 1 to 8, a side that is not one,
 *   and moves that are not a list of strings.
 * @example
 * parseSavedComputerGame('{"version":1,"level":4,"playerColor":"white","moves":["e2e4"]}');
 * // { level: 4, playerColor: 'white', moves: ['e2e4'], isResigned: false }
 * parseSavedComputerGame('{"version":1,"level":9,"playerColor":"white","moves":[]}'); // null
 */
export function parseSavedComputerGame(text) {
  if (typeof text !== 'string') return null;
  const savedGame = parseJson(text);
  const isCurrentVersion = savedGame?.version === SAVED_COMPUTER_GAME_VERSION;
  if (!isCurrentVersion) return null;
  const { id, level, playerColor, moves, isResigned } = savedGame;
  const isReadable = isComputerLevel(level) && isColor(playerColor) && isStringList(moves);
  if (!isReadable) return null;
  return {
    id: isGameId(id) ? id : undefined,
    level,
    playerColor,
    moves,
    isResigned: isResigned === true,
  };
}
