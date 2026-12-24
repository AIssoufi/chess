import { API_ERROR_CODES, API_STATUSES } from '../api/constants.js';
import { errorResponse, hasJsonBody, jsonResponse, readJsonObject } from '../api/utils.js';
import { PSEUDO_ERROR_CODES, PSEUDO_WRITE_RESULTS } from '../profile/constants.js';
import { findProfile, savePseudo } from '../profile/queries.js';
import { findSettings, saveSettings } from '../settings/queries.js';
import { ME_ALLOW_HEADER, ME_ERROR_CODES, ME_METHODS } from './constants.js';
import { readAccountChanges } from './utils.js';

/**
 * The account of the signed-in player, as `GET /api/me` gives it. The ratings come with their step
 * of phase 4.
 *
 * @typedef {object} Me
 * @property {string} id The id of the player.
 * @property {string} email The e-mail address.
 * @property {boolean} emailVerified Whether the player followed the link of the confirmation
 *   e-mail; the app shows « Confirmez votre adresse e-mail » until then.
 * @property {string | null} pseudo The pseudo, or `null` until the player has one.
 * @property {string} createdAt When the account was created, in ISO 8601.
 * @property {Record<string, unknown>} settings The settings that the account keeps, by name; an
 *   empty object until a device gives it its own.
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
  const [profile, settings] = await Promise.all([
    findProfile({ db, userId: user.id }),
    findSettings({ db, userId: user.id }),
  ]);
  return {
    id: user.id,
    email: user.email,
    emailVerified: user.emailVerified,
    pseudo: profile?.pseudo ?? null,
    createdAt: new Date(user.createdAt).toISOString(),
    settings,
  };
}

/**
 * Changes the account of the signed-in player from a JSON body with one of these fields or more:
 * `pseudo`, the new pseudo; `settings`, the settings that the player changed, which replace those
 * of the account; `initialSettings`, those of the device, which only fill the settings that the
 * account does not keep yet. A body with one bad field changes nothing, nor does one whose
 * `accountId` is not the player of the session: a device may send the changes of a player just as
 * another one signs in on it.
 *
 * @param {object} params
 * @param {Request} params.request The `PATCH` request.
 * @param {D1Database} params.db The database of the accounts.
 * @param {SessionUser} params.user The user of the session.
 * @returns {Promise<Response>} 200 with the account, 415 without a JSON body, 400 `INVALID_BODY`
 *   without any of these fields or with an `accountId` that is not a text, 400 `INVALID_PSEUDO` for
 *   a pseudo that breaks the rules, 400 `INVALID_SETTINGS` for an unknown setting or a value that a
 *   setting may not take, 409 `OTHER_ACCOUNT` for the changes of another account, 409
 *   `PSEUDO_TAKEN` for a pseudo that another player has.
 */
async function changeMe({ request, db, user }) {
  if (!hasJsonBody(request)) {
    return errorResponse({
      code: API_ERROR_CODES.unsupportedMediaType,
      status: API_STATUSES.unsupportedMediaType,
    });
  }
  const body = await readJsonObject(request);
  const { errorCode, accountId, pseudo, settings, initialSettings } = readAccountChanges(body);
  if (errorCode !== null) {
    return errorResponse({ code: errorCode, status: API_STATUSES.badRequest });
  }
  const isForAnotherAccount = accountId !== null && accountId !== user.id;
  if (isForAnotherAccount) {
    return errorResponse({ code: ME_ERROR_CODES.otherAccount, status: API_STATUSES.conflict });
  }

  if (pseudo !== null) {
    const result = await savePseudo({ db, userId: user.id, pseudo });
    if (result === PSEUDO_WRITE_RESULTS.taken) {
      return errorResponse({ code: PSEUDO_ERROR_CODES.taken, status: API_STATUSES.conflict });
    }
  }
  const hasSettings = settings !== null || initialSettings !== null;
  if (hasSettings) await saveSettings({ db, userId: user.id, settings, initialSettings });
  return jsonResponse({ body: await readMe({ db, user }), status: API_STATUSES.ok });
}

/**
 * Answers `/api/me`, the account of the signed-in player: `GET` reads it, `PATCH` changes its
 * pseudo and its settings. A request without a session gets a 401, and any other method a 405.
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
