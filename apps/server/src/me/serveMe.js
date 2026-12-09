import { API_ERROR_CODES, API_STATUSES } from '../api/constants.js';
import { errorResponse, hasJsonBody, jsonResponse, readJsonObject } from '../api/utils.js';
import { PSEUDO_ERROR_CODES, PSEUDO_WRITE_RESULTS } from '../profile/constants.js';
import { findProfile, savePseudo } from '../profile/queries.js';
import { normalizePseudo } from '../profile/utils.js';
import { ME_ALLOW_HEADER, ME_METHODS } from './constants.js';

/**
 * The account of the signed-in player, as `GET /api/me` gives it. The settings and the ratings
 * come with their steps of phase 3 and 4.
 *
 * @typedef {object} Me
 * @property {string} id The id of the player.
 * @property {string} email The e-mail address.
 * @property {boolean} emailVerified Whether the player followed the link of the confirmation
 *   e-mail; the app shows « Confirmez votre adresse e-mail » until then.
 * @property {string | null} pseudo The pseudo, or `null` until the player has one.
 * @property {string} createdAt When the account was created, in ISO 8601.
 */

/**
 * The user of a session of Better Auth, the fields that `Me` gives.
 *
 * @typedef {object} SessionUser
 * @property {string} id The id of the user.
 * @property {string} email The e-mail address.
 * @property {boolean} emailVerified Whether the address is confirmed.
 * @property {Date} createdAt When the user was created.
 */

/**
 * Reads the account of a signed-in player.
 *
 * @param {object} params
 * @param {D1Database} params.db The database of the accounts.
 * @param {SessionUser} params.user The user of the session.
 * @returns {Promise<Me>} The account.
 */
async function readMe({ db, user }) {
  const profile = await findProfile({ db, userId: user.id });
  return {
    id: user.id,
    email: user.email,
    emailVerified: user.emailVerified,
    pseudo: profile?.pseudo ?? null,
    createdAt: new Date(user.createdAt).toISOString(),
  };
}

/**
 * Changes the pseudo of the signed-in player from the JSON body `{ "pseudo": "…" }`.
 *
 * @param {object} params
 * @param {Request} params.request The `PATCH` request.
 * @param {D1Database} params.db The database of the accounts.
 * @param {SessionUser} params.user The user of the session.
 * @returns {Promise<Response>} 200 with the account, 415 without a JSON body, 400 `INVALID_BODY`
 *   without a pseudo, 400 `INVALID_PSEUDO` for one that breaks the rules, 409 `PSEUDO_TAKEN` for
 *   one that another player has.
 */
async function changeMe({ request, db, user }) {
  if (!hasJsonBody(request)) {
    return errorResponse({
      code: API_ERROR_CODES.unsupportedMediaType,
      status: API_STATUSES.unsupportedMediaType,
    });
  }
  const body = await readJsonObject(request);
  const hasPseudo = body !== null && Object.hasOwn(body, 'pseudo');
  if (!hasPseudo) {
    return errorResponse({ code: API_ERROR_CODES.invalidBody, status: API_STATUSES.badRequest });
  }
  const pseudo = normalizePseudo(body.pseudo);
  if (pseudo === null) {
    return errorResponse({ code: PSEUDO_ERROR_CODES.invalid, status: API_STATUSES.badRequest });
  }
  const result = await savePseudo({ db, userId: user.id, pseudo });
  if (result === PSEUDO_WRITE_RESULTS.taken) {
    return errorResponse({ code: PSEUDO_ERROR_CODES.taken, status: API_STATUSES.conflict });
  }
  return jsonResponse({ body: await readMe({ db, user }), status: API_STATUSES.ok });
}

/**
 * Answers `/api/me`, the account of the signed-in player: `GET` reads it, `PATCH` changes its
 * pseudo. A request without a session gets a 401, and any other method a 405.
 *
 * @param {object} params
 * @param {Request} params.request The request.
 * @param {D1Database} params.db The database of the accounts.
 * @param {() => Promise<{ user: SessionUser } | null>} params.readSession Reads the session of the
 *   request with Better Auth, which it creates: only a request with an allowed method calls it,
 *   since an instance of Better Auth that no request awaits leaves its start pending, and the next
 *   request of the isolate then waits for ever.
 * @returns {Promise<Response>} The answer, in JSON, never cached.
 */
export async function serveMe({ request, db, readSession }) {
  const isAllowedMethod = Object.values(ME_METHODS).includes(request.method);
  if (!isAllowedMethod) {
    return errorResponse({
      code: API_ERROR_CODES.methodNotAllowed,
      status: API_STATUSES.methodNotAllowed,
      headers: { Allow: ME_ALLOW_HEADER },
    });
  }
  const session = await readSession();
  if (session === null) {
    return errorResponse({ code: API_ERROR_CODES.unauthorized, status: API_STATUSES.unauthorized });
  }
  if (request.method === ME_METHODS.change) return changeMe({ request, db, user: session.user });

  return jsonResponse({ body: await readMe({ db, user: session.user }), status: API_STATUSES.ok });
}
