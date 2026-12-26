import { judgeGame } from '../../../apps/server/src/games/domain/judgeGame.js';
import {
  ACCOUNT_API_PATHS,
  ACCOUNT_METHODS,
  SIGNED_IN_STORAGE_KEY,
} from '../../../apps/web/src/account/constants.js';
import {
  CURSOR_PARAM,
  GAMES_API_PATH,
  GAMES_PER_PAGE,
} from '../../../apps/web/src/history/constants.js';
import {
  ACCOUNT_API_PATTERN,
  NOT_IMPLEMENTED_STATUS,
  OK_STATUS,
  SAMPLE_ACCOUNT,
  SESSION_PATHS,
  STATUS_ONLY_PATHS,
} from './constants.js';

/**
 * Reads the JSON body of a request.
 *
 * @param {import('@playwright/test').Request} request The request.
 * @returns {unknown} Its body, `null` without one or when it is not JSON.
 */
function readJsonBody(request) {
  try {
    return request.postDataJSON();
  } catch {
    return null;
  }
}

/**
 * Changes the settings that an account keeps, as `PATCH /api/me` does: the changes replace the
 * kept values, and the first settings of a device fill only what the account does not keep.
 *
 * @param {object} params
 * @param {typeof SAMPLE_ACCOUNT} params.account The account.
 * @param {{ settings?: object, initialSettings?: object } | null} params.body The body of the
 *   request.
 * @returns {typeof SAMPLE_ACCOUNT} The account with its new settings.
 */
function changeSettings({ account, body }) {
  const settings = { ...body?.initialSettings, ...account.settings, ...body?.settings };
  return { ...account, settings };
}

/**
 * Reads a page of the games of an account, as `GET /api/games` does.
 *
 * @param {object} params
 * @param {import('../../../apps/web/src/history/api.js').HistoryGame[]} params.games The games of
 *   the account, the last to end first.
 * @param {URL} params.url The address of the request, with the id of the last game of the page
 *   before as its cursor.
 * @returns {import('../../../apps/web/src/history/api.js').HistoryPage} The page.
 */
function readGames({ games, url }) {
  const cursor = url.searchParams.get(CURSOR_PARAM);
  const start = games.findIndex(({ id }) => id === cursor) + 1;
  return { games: games.slice(start, start + GAMES_PER_PAGE), total: games.length };
}

/**
 * Adds a finished game to those of an account, as `POST /api/games` does: with the result that the
 * rules of the Worker find, and once for each id.
 *
 * @param {object} params
 * @param {import('../../../apps/web/src/history/api.js').HistoryGame[]} params.games The games of
 *   the account, the last to end first.
 * @param {import('../../../apps/web/src/history/api.js').FinishedGame} params.game The game of the
 *   request.
 * @returns {import('../../../apps/web/src/history/api.js').HistoryGame[]} The games with it.
 */
function keepGame({ games, game }) {
  if (games.some(({ id }) => id === game.id)) return games;
  const { id, mode, level, playerColor } = game;
  const keptGame = { id, mode, level, playerColor, ...judgeGame(game) };
  return [{ ...keptGame, endedAt: new Date().toISOString() }, ...games];
}

/**
 * Answers the requests of the API of the accounts in place of the Worker, as Better Auth,
 * `/api/me` and `/api/games` answer a success: the sign-up and the sign-in start a session, the
 * sign-out ends it, the account of the sign-up waits for the confirmation of its address, and the
 * account keeps the settings and the finished games that the page gives it. The page keeps no
 * cookie: the session lives in the returned state. A path that the API does not know answers
 * `NOT_IMPLEMENTED_STATUS`, which fails the test through its console error.
 *
 * @param {object} params
 * @param {import('@playwright/test').Page} params.page The page.
 * @param {Partial<typeof SAMPLE_ACCOUNT>} [params.account] What the account changes from
 *   `SAMPLE_ACCOUNT`.
 * @param {boolean} [params.isSignedIn] Whether the session has started, `false` by default; the
 *   page also keeps the hint of a session then, as after a sign-in.
 * @param {import('../../../apps/web/src/history/api.js').HistoryGame[]} [params.games] The finished
 *   games of the account, the last to end first; none by default.
 * @returns {Promise<{ isSignedIn: boolean, account: object, games: object[], requests: {
 *   path: string, body: unknown }[] }>} The state of the API, which the answers change, and every
 *   request it received, in order.
 */
export async function answerAccountApi({ page, account = {}, isSignedIn = false, games = [] }) {
  const state = { isSignedIn, account: { ...SAMPLE_ACCOUNT, ...account }, games, requests: [] };
  if (isSignedIn) {
    await page.addInitScript((key) => localStorage.setItem(key, 'true'), SIGNED_IN_STORAGE_KEY);
  }

  await page.route(ACCOUNT_API_PATTERN, (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname;
    const body = readJsonBody(request);
    state.requests.push({ path, body });

    if (path === ACCOUNT_API_PATHS.signUp) {
      state.account = { ...state.account, email: body.email, pseudo: body.pseudo };
      state.account.emailVerified = false;
    }
    if (SESSION_PATHS.start.has(path)) state.isSignedIn = true;
    if (SESSION_PATHS.end.has(path)) state.isSignedIn = false;

    const isMeOfSession = path === ACCOUNT_API_PATHS.me && state.isSignedIn;
    const isChange = isMeOfSession && request.method() === ACCOUNT_METHODS.change;
    if (isChange) state.account = changeSettings({ account: state.account, body });
    if (isMeOfSession) return route.fulfill({ status: OK_STATUS, json: state.account });

    const isGamesOfSession = path === GAMES_API_PATH && state.isSignedIn;
    const isFinishedGame = isGamesOfSession && request.method() === ACCOUNT_METHODS.send;
    if (isFinishedGame) {
      state.games = keepGame({ games: state.games, game: body });
      return route.fulfill({ status: OK_STATUS, json: { id: body.id } });
    }
    if (isGamesOfSession) {
      return route.fulfill({ status: OK_STATUS, json: readGames({ games: state.games, url }) });
    }

    if (SESSION_PATHS.start.has(path)) {
      return route.fulfill({ status: OK_STATUS, json: { user: state.account } });
    }
    if (SESSION_PATHS.end.has(path)) {
      return route.fulfill({ status: OK_STATUS, json: { success: true } });
    }
    if (STATUS_ONLY_PATHS.has(path)) {
      return route.fulfill({ status: OK_STATUS, json: { status: true } });
    }
    return route.fulfill({ status: NOT_IMPLEMENTED_STATUS, json: {} });
  });
  return state;
}

/**
 * Finds the body of the last request of the API to a path.
 *
 * @param {object} params
 * @param {{ requests: { path: string, body: unknown }[] }} params.state The state of
 *   `answerAccountApi`.
 * @param {string} params.path One of `ACCOUNT_API_PATHS`.
 * @returns {unknown} Its body, `undefined` when the page sent no such request.
 */
export function readLastBody({ state, path }) {
  return state.requests.findLast((request) => request.path === path)?.body;
}
