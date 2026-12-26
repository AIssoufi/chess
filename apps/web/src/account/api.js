import {
  ACCOUNT_API_PATHS,
  ACCOUNT_ERROR_CODES,
  ACCOUNT_METHODS,
  CONFIRMATION_CALLBACK_PATH,
  JSON_MEDIA_TYPE,
  RESET_PASSWORD_CALLBACK_PATH,
} from './constants.js';
import { AccountRequestError } from './errors.js';
import { isSessionMissing, readJsonBody, toAccountRequestError } from './utils.js';

/**
 * The account of the signed-in player, as `GET /api/me` gives it (`apps/server/src/me/serveMe.js`).
 *
 * @typedef {object} Account
 * @property {string} id The id of the player.
 * @property {string} email The e-mail address.
 * @property {boolean} emailVerified Whether the player followed the link of the confirmation
 *   e-mail.
 * @property {string | null} pseudo The pseudo, `null` until the player has one.
 * @property {string} createdAt When the account was created, in ISO 8601.
 * @property {Record<string, unknown>} [settings] The settings that the account keeps, by name, as
 *   any version of the app wrote them; missing from an older version of the API.
 */

/**
 * @typedef {object} AccountRequestParams
 * @property {string} path One of `ACCOUNT_API_PATHS`.
 * @property {string} [method] The method, `POST` by default.
 * @property {Record<string, unknown>} [body] The JSON body of any request but a `GET`, an empty
 *   object by default.
 * @property {boolean} [keepsAlive] Whether the browser goes on with the request once the player
 *   leaves the page; `false` by default. Its body must stay under 64 KiB.
 */

/**
 * Sends a request to the API of the accounts, on the site itself, with the cookie of the session.
 *
 * @param {AccountRequestParams} params
 * @returns {Promise<unknown>} The JSON body of a successful answer, `null` when it has none.
 * @throws {AccountRequestError} The error of an answer that did not succeed, or of the code
 *   `NETWORK_ERROR` when no answer came.
 */
export async function sendAccountRequest({
  path,
  method = ACCOUNT_METHODS.send,
  body = {},
  keepsAlive = false,
}) {
  const isRead = method === ACCOUNT_METHODS.read;
  const init = isRead
    ? { method, credentials: 'same-origin' }
    : {
        method,
        credentials: 'same-origin',
        headers: { 'Content-Type': JSON_MEDIA_TYPE },
        body: JSON.stringify(body),
        ...(keepsAlive && { keepalive: true }),
      };

  let response;
  try {
    response = await fetch(path, init);
  } catch {
    throw new AccountRequestError({ code: ACCOUNT_ERROR_CODES.network });
  }
  const answer = await readJsonBody(response);
  if (!response.ok) throw toAccountRequestError({ response, body: answer });
  return answer;
}

/**
 * Reads the account of the signed-in player.
 *
 * @returns {Promise<Account | null>} The account, or `null` when the browser has no session, as
 *   after it expired.
 * @throws {AccountRequestError} When the API refuses for another reason or does not answer.
 */
export async function fetchAccount() {
  try {
    return /** @type {Account} */ (
      await sendAccountRequest({ path: ACCOUNT_API_PATHS.me, method: ACCOUNT_METHODS.read })
    );
  } catch (error) {
    if (isSessionMissing(error)) return null;
    throw error;
  }
}

/**
 * @typedef {object} ChangeAccountSettingsParams
 * @property {string} [accountId] The id of the account that the settings are for, which the API
 *   compares with the session; without it, the API gives them to any player signed in.
 * @property {Partial<import('../settings/types.js').Settings>} [settings] The settings that the
 *   player changed, which replace those of the account.
 * @property {Partial<import('../settings/types.js').Settings>} [initialSettings] The settings of
 *   the device, which only fill those that the account does not keep yet.
 */

/**
 * Gives settings to the account of the signed-in player, which keeps its other settings.
 *
 * @param {ChangeAccountSettingsParams} [params]
 * @returns {Promise<Account>} The account, with the settings that it keeps now.
 * @throws {AccountRequestError} `UNAUTHORIZED` without a session, `OTHER_ACCOUNT` when the session
 *   is the one of another player, `INVALID_SETTINGS`…
 */
export async function changeAccountSettings({
  accountId,
  settings = {},
  initialSettings = {},
} = {}) {
  return /** @type {Account} */ (
    await sendAccountRequest({
      path: ACCOUNT_API_PATHS.me,
      method: ACCOUNT_METHODS.change,
      body: { accountId, settings, initialSettings },
    })
  );
}

/**
 * @typedef {object} SignInParams
 * @property {string} email The e-mail address of the account.
 * @property {string} password Its password.
 */

/**
 * Signs in with an e-mail address and a password: the API sets the cookie of the session.
 *
 * @param {SignInParams} params
 * @returns {Promise<unknown>} The answer of Better Auth.
 * @throws {AccountRequestError} `INVALID_EMAIL_OR_PASSWORD`, `TOO_MANY_REQUESTS` after 5 tries…
 */
export function signIn({ email, password }) {
  return sendAccountRequest({ path: ACCOUNT_API_PATHS.signIn, body: { email, password } });
}

/**
 * @typedef {object} SignUpParams
 * @property {string} pseudo The pseudo that the other players will see.
 * @property {string} email The e-mail address, which the confirmation e-mail goes to.
 * @property {string} password The password.
 */

/**
 * Creates an account, which signs the player in at once and sends the confirmation e-mail, whose
 * link leads to `CONFIRMATION_CALLBACK_PATH`.
 *
 * @param {SignUpParams} params
 * @returns {Promise<unknown>} The answer of Better Auth.
 * @throws {AccountRequestError} `PSEUDO_TAKEN`, `INVALID_PSEUDO`, an e-mail address already used,
 *   a password too short or without letters and digits…
 */
export function signUp({ pseudo, email, password }) {
  return sendAccountRequest({
    path: ACCOUNT_API_PATHS.signUp,
    body: { pseudo, email, password, callbackURL: CONFIRMATION_CALLBACK_PATH },
  });
}

/**
 * Ends the session of this browser.
 *
 * @returns {Promise<unknown>} The answer of Better Auth.
 * @throws {AccountRequestError} When the API does not answer.
 */
export function signOut() {
  return sendAccountRequest({ path: ACCOUNT_API_PATHS.signOut });
}

/**
 * Asks for the e-mail of « Mot de passe oublié », whose link opens the sign-in screen with its
 * token. The API answers the same whether the account exists or not.
 *
 * @param {object} params
 * @param {string} params.email The e-mail address of the account.
 * @returns {Promise<unknown>} The answer of Better Auth.
 * @throws {AccountRequestError} `TOO_MANY_REQUESTS` within a minute of the previous e-mail…
 */
export function requestPasswordReset({ email }) {
  return sendAccountRequest({
    path: ACCOUNT_API_PATHS.requestPasswordReset,
    body: { email, redirectTo: RESET_PASSWORD_CALLBACK_PATH },
  });
}

/**
 * @typedef {object} ResetPasswordParams
 * @property {string} token The token that the link of the e-mail gave.
 * @property {string} newPassword The new password.
 */

/**
 * Sets a new password from the link of the e-mail, which signs every device out.
 *
 * @param {ResetPasswordParams} params
 * @returns {Promise<unknown>} The answer of Better Auth.
 * @throws {AccountRequestError} `INVALID_TOKEN` for a link expired or already used, a password too
 *   short or without letters and digits…
 */
export function resetPassword({ token, newPassword }) {
  return sendAccountRequest({
    path: ACCOUNT_API_PATHS.resetPassword,
    body: { token, newPassword },
  });
}

/**
 * Sends the confirmation e-mail again, once a minute at most.
 *
 * @param {object} params
 * @param {string} params.email The e-mail address of the account.
 * @returns {Promise<unknown>} The answer of Better Auth.
 * @throws {AccountRequestError} `TOO_MANY_REQUESTS` within a minute of the previous e-mail…
 */
export function sendVerificationEmail({ email }) {
  return sendAccountRequest({
    path: ACCOUNT_API_PATHS.sendVerificationEmail,
    body: { email, callbackURL: CONFIRMATION_CALLBACK_PATH },
  });
}
