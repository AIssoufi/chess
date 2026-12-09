import { MAX_GAME_PLIES } from '../constants.js';
import { startEngineProcess } from './engine-process.js';
import { playGame } from './game.js';

/**
 * @typedef {object} GameRecord
 * @property {number} white The level that played white.
 * @property {number} black The level that played black.
 * @property {string} opening The name of the opening the game started from.
 * @property {number} whiteScore The score of white: 1, 0.5 or 0.
 * @property {string} termination Why the game ended.
 * @property {number} plies The number of half-moves of the game, its opening included.
 * @property {string} moves The moves of the game in UCI, separated by spaces.
 */

/**
 * @typedef {object} PlayScheduledGameParams
 * @property {import('./schedule.js').ScheduledGame} game The game to play.
 * @property {number} [maxPlies] The most half-moves of the game: `MAX_GAME_PLIES` by default.
 * @property {typeof startEngineProcess} [startEngine] Starts the engine of a level: the engine of
 *   the site in a Node.js process by default.
 */

/**
 * Plays a game of a match: starts an engine at the level of each side, plays the game from its
 * opening, then stops both engines, even when the game fails.
 *
 * @param {PlayScheduledGameParams} params
 * @returns {Promise<GameRecord>} The record of the game.
 */
export async function playScheduledGame({
  game,
  maxPlies = MAX_GAME_PLIES,
  startEngine = startEngineProcess,
}) {
  const white = startEngine({ level: game.white });
  let black;
  try {
    black = startEngine({ level: game.black });
    const { whiteScore, termination, moves } = await playGame({
      white,
      black,
      opening: game.opening.moves,
      maxPlies,
    });
    return {
      white: game.white,
      black: game.black,
      opening: game.opening.name,
      whiteScore,
      termination,
      plies: moves.length,
      moves: moves.join(' '),
    };
  } finally {
    white.quit();
    black?.quit();
  }
}
