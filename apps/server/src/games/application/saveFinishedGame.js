import { SAVE_RESULTS } from './constants.js';

/**
 * Finds how a game ended, `judgeGame` out of the request of the player, whose CPU time is too short
 * for a long game.
 *
 * @typedef {(game: import('../domain/types.js').FinishedGame) =>
 *   Promise<import('../domain/types.js').Verdict | null>} Judge
 */

/**
 * A game as an account keeps it.
 *
 * @typedef {object} SavedGame
 * @property {string} id The id of the game.
 * @property {'local' | 'computer'} mode How it was played.
 * @property {string[]} moves The moves in UCI.
 * @property {'white' | 'black' | 'draw'} result The color that won, or `draw`.
 * @property {string} endReason How it ended.
 * @property {string} endedAt When it ended, in ISO 8601.
 * @property {number | null} level The level of the computer, `null` on one screen.
 * @property {'white' | 'black' | null} playerColor The color of the player, `null` on one screen.
 */

/**
 * Keeps a game in an account; a game that the account already keeps stays as it is.
 *
 * @typedef {(params: { userId: string, game: SavedGame }) => Promise<void>} AddGame
 */

/**
 * Keeps a finished game in the account of its player, with the result that its moves give.
 *
 * @param {object} params
 * @param {string} params.userId The id of the player.
 * @param {import('../domain/types.js').FinishedGame} params.finishedGame The game.
 * @param {Date} params.now The time, which becomes the date of the end.
 * @param {Judge} params.judge Finds how the game ended.
 * @param {AddGame} params.addGame Keeps the game.
 * @returns {Promise<string>} One of `SAVE_RESULTS`: `saved`, for a game already kept too, or
 *   `refused` for one that is not a finished game.
 */
export async function saveFinishedGame({ userId, finishedGame, now, judge, addGame }) {
  const verdict = await judge(finishedGame);
  if (verdict === null) return SAVE_RESULTS.refused;

  const { id, mode, moves, level, playerColor } = finishedGame;
  const game = { id, mode, moves, level, playerColor, ...verdict, endedAt: now.toISOString() };
  await addGame({ userId, game });
  return SAVE_RESULTS.saved;
}
