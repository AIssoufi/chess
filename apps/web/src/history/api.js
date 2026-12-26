import { sendAccountRequest } from '../account/api.js';
import { ACCOUNT_METHODS } from '../account/constants.js';
import { CURSOR_PARAM, GAMES_API_PATH } from './constants.js';

/**
 * A finished game as the API receives it.
 *
 * @typedef {object} FinishedGame
 * @property {string} id The id of the game, the same each time that it is sent.
 * @property {string} mode One of `GAME_MODES`.
 * @property {string[]} moves Its moves in UCI, in order.
 * @property {string | null} ending One of `CHOSEN_ENDINGS`, `null` when the last position ended it.
 * @property {number | null} level The level of the computer, `null` on one screen.
 * @property {import('../game/types.js').Color | null} playerColor The side of the player against
 *   the computer, `null` on one screen.
 */

/**
 * @typedef {object} SendFinishedGameParams
 * @property {string} accountId The id of the account of the player, which the API compares with the
 *   session.
 * @property {FinishedGame} game The game.
 */

/**
 * Gives a finished game to the account of the signed-in player. The request goes on when the player
 * leaves the page at once; a game sent twice stays one game.
 *
 * @param {SendFinishedGameParams} params
 * @returns {Promise<unknown>} Resolves once the account holds the game.
 * @throws {import('../account/errors.js').AccountRequestError} `UNAUTHORIZED` without a session,
 *   `OTHER_ACCOUNT` when the session is the one of another player, `INVALID_GAME`…
 */
export function sendFinishedGame({ accountId, game }) {
  return sendAccountRequest({
    path: GAMES_API_PATH,
    body: { accountId, ...game },
    keepsAlive: true,
  });
}

/**
 * A game of the history, as the API gives it.
 *
 * @typedef {object} HistoryGame
 * @property {string} id The id of the game.
 * @property {string} mode One of `GAME_MODES`.
 * @property {'white' | 'black' | 'draw'} result The side that won, or a draw.
 * @property {string} endReason How it ended, such as `checkmate`, a key of the endings of the screen.
 * @property {string} endedAt When it ended, in ISO 8601.
 * @property {number | null} level The level of the computer, `null` on one screen.
 * @property {import('../game/types.js').Color | null} playerColor The side of the player against
 *   the computer, `null` on one screen.
 */

/**
 * A page of the history.
 *
 * @typedef {object} HistoryPage
 * @property {HistoryGame[]} games Its games, the last to end first: `GAMES_PER_PAGE` at most.
 * @property {number} total How many games the account holds.
 */

/**
 * Reads a page of the finished games of the signed-in player.
 *
 * @param {string | null} [cursor] The id of the last game of the page before; the most recent games
 *   without it.
 * @returns {Promise<HistoryPage>} The page.
 * @throws {import('../account/errors.js').AccountRequestError} `UNAUTHORIZED` without a session, and
 *   the error of the network or of the server.
 */
export async function fetchGames(cursor = null) {
  const search = cursor === null ? '' : `?${new URLSearchParams({ [CURSOR_PARAM]: cursor })}`;
  return /** @type {HistoryPage} */ (
    await sendAccountRequest({ path: `${GAMES_API_PATH}${search}`, method: ACCOUNT_METHODS.read })
  );
}
