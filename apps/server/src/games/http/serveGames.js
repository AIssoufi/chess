import { API_ERROR_CODES, API_STATUSES } from '../../api/constants.js';
import { errorResponse, hasJsonBody, jsonResponse, readJsonObject } from '../../api/utils.js';
import { SAVE_RESULTS } from '../application/constants.js';
import { saveFinishedGame } from '../application/saveFinishedGame.js';
import { findGames, insertGame } from '../infra/queries.js';
import {
  CURSOR_PARAM,
  GAMES_ALLOW_HEADER,
  GAMES_ERROR_CODES,
  GAMES_METHODS,
  GAMES_PER_PAGE,
} from './constants.js';
import { readFinishedGame } from './utils.js';

/**
 * Keeps a finished game of the signed-in player, from a JSON body: its `id`, its `mode`, its
 * `moves` in UCI, its `ending` when the players declared it, the `level` and the `playerColor`
 * against the computer, and the `accountId` of the player when the game ended, since another one may
 * sign in on the device meanwhile.
 *
 * @param {object} params
 * @param {Request} params.request The `POST` request.
 * @param {D1Database} params.db The database of the accounts.
 * @param {string} params.userId The id of the player.
 * @param {import('../application/saveFinishedGame.js').Judge} params.judge Finds how a game ended.
 * @returns {Promise<Response>} 200 with the id of the game, the same for a game already kept; 415
 *   without a JSON body, 400 `INVALID_BODY` for a field that is missing or wrong, 400
 *   `INVALID_GAME` for an illegal move or a game that is not finished, 409 `OTHER_ACCOUNT` for a
 *   game of another account.
 */
async function addGame({ request, db, userId, judge }) {
  if (!hasJsonBody(request)) {
    return errorResponse({
      code: API_ERROR_CODES.unsupportedMediaType,
      status: API_STATUSES.unsupportedMediaType,
    });
  }
  const received = readFinishedGame(await readJsonObject(request));
  if (received === null) {
    return errorResponse({ code: API_ERROR_CODES.invalidBody, status: API_STATUSES.badRequest });
  }
  const { accountId, finishedGame } = received;
  if (accountId !== userId) {
    return errorResponse({ code: GAMES_ERROR_CODES.otherAccount, status: API_STATUSES.conflict });
  }

  const result = await saveFinishedGame({
    userId,
    finishedGame,
    now: new Date(),
    judge,
    addGame: (params) => insertGame({ db, ...params }),
  });
  if (result === SAVE_RESULTS.refused) {
    return errorResponse({ code: GAMES_ERROR_CODES.invalidGame, status: API_STATUSES.badRequest });
  }
  return jsonResponse({ body: { id: finishedGame.id }, status: API_STATUSES.ok });
}

/**
 * Answers `/api/games`, the finished games of the signed-in player: `GET` reads 10 of them, the
 * last to end first, after the game that `cursor` names, with the `total` of the account; `POST`
 * keeps one. A request without a session gets a 401, and any other method a 405.
 *
 * @param {object} params
 * @param {Request} params.request The request.
 * @param {D1Database} params.db The database of the accounts.
 * @param {() => Promise<{ user: { id: string } } | null>} params.readSession Reads the session of
 *   the request, only for an allowed method, as `serveMe` says.
 * @param {import('../application/saveFinishedGame.js').Judge} params.judge Finds how a game ended.
 * @returns {Promise<Response>} The answer, in JSON, never cached.
 */
export async function serveGames({ request, db, readSession, judge }) {
  const isAllowedMethod = Object.values(GAMES_METHODS).includes(request.method);
  if (!isAllowedMethod) {
    return errorResponse({
      code: API_ERROR_CODES.methodNotAllowed,
      status: API_STATUSES.methodNotAllowed,
      headers: { Allow: GAMES_ALLOW_HEADER },
    });
  }
  const session = await readSession();
  if (session === null) {
    return errorResponse({ code: API_ERROR_CODES.unauthorized, status: API_STATUSES.unauthorized });
  }
  const userId = session.user.id;
  if (request.method === GAMES_METHODS.add) return addGame({ request, db, userId, judge });

  const cursor = new URL(request.url).searchParams.get(CURSOR_PARAM);
  const page = await findGames({ db, userId, cursor, limit: GAMES_PER_PAGE });
  return jsonResponse({ body: page, status: API_STATUSES.ok });
}
