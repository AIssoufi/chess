import { createAuth } from '../auth/createAuth.js';
import { isAuthPath, readAccountSettings } from '../auth/utils.js';
import { createResendSender } from '../email/resend.js';
import { GAMES_PATH } from '../games/http/constants.js';
import { serveGames } from '../games/http/serveGames.js';
import { createJudge } from '../games/infra/utils.js';
import { ME_PATH } from '../me/constants.js';
import { serveMe } from '../me/serveMe.js';
import { createPasswordHashing } from '../passwords/utils.js';
import { API_ERROR_CODES, API_STATUSES } from './constants.js';
import { errorResponse, withApiHeaders } from './utils.js';

/**
 * Answers a request of the accounts, once their settings are read: Better Auth under `/api/auth`,
 * the account of the player at `/api/me`, its finished games at `/api/games`.
 *
 * @param {object} params
 * @param {Request} params.request The request.
 * @param {import('../auth/utils.js').AccountSettings} params.settings The settings of the accounts.
 * @returns {Promise<Response>} The answer.
 */
async function serveAccounts({ request, settings }) {
  const { db, secret, resendApiKey, emailFrom, passwordHasher, gameReferee } = settings;
  const { origin, pathname } = new URL(request.url);
  const sendEmail = createResendSender({ apiKey: resendApiKey, from: emailFrom });
  const passwordHashing = createPasswordHashing(passwordHasher);
  const startAuth = () => createAuth({ db, secret, baseURL: origin, sendEmail, passwordHashing });

  if (isAuthPath(pathname)) return withApiHeaders(await startAuth().handler(request));
  const readSession = () => startAuth().api.getSession({ headers: request.headers });
  if (pathname === GAMES_PATH) {
    return serveGames({ request, db, readSession, judge: createJudge(gameReferee) });
  }
  return serveMe({ request, db, readSession });
}

/**
 * Answers a request of the API, under `/api/`: the accounts of phase 3 (ADR 0016) at `/api/auth/*`,
 * `/api/me` and `/api/games`, a 404 for any other path. The accounts answer 503 while a binding
 * they need is missing (`docs/accounts-setup.md`), and when the database fails. Every answer is
 * JSON, but the redirects of the links of the e-mails, and is never cached.
 *
 * @param {object} params
 * @param {Request} params.request The request.
 * @param {Partial<import('../auth/utils.js').WorkerEnv>} params.env The bindings of the Worker.
 * @returns {Promise<Response>} The answer.
 */
export async function serveApi({ request, env }) {
  const { pathname } = new URL(request.url);
  const isAccountsPath = isAuthPath(pathname) || [ME_PATH, GAMES_PATH].includes(pathname);
  if (!isAccountsPath) {
    return errorResponse({ code: API_ERROR_CODES.notFound, status: API_STATUSES.notFound });
  }

  const unavailable = {
    code: API_ERROR_CODES.accountsUnavailable,
    status: API_STATUSES.serviceUnavailable,
  };
  const settings = readAccountSettings(env);
  if (settings === null) return errorResponse(unavailable);

  try {
    return await serveAccounts({ request, settings });
  } catch (error) {
    console.error(`${request.method} ${pathname} failed.`, error);
    return errorResponse(unavailable);
  }
}
