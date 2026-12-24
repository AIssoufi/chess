import {
  ACCOUNT_ERROR_CODES,
  ACCOUNT_MESSAGES,
  HTTP_STATUSES,
  RETRY_AFTER_HEADER,
  SECONDS_PER_MINUTE,
} from './constants.js';
import { AccountRequestError } from './errors.js';

/**
 * @typedef {object} ErrorCodeParams
 * @property {number} status The HTTP status of the answer.
 * @property {unknown} body Its JSON body, `null` when it had none.
 */

/**
 * Reads the code of an error of the API: the `code` of its body, as Better Auth and the Worker
 * write it, or one that the status gives when the body has none, as the 429 of the rate limit.
 *
 * @param {ErrorCodeParams} params
 * @returns {string} The code, `SERVER_ERROR` for an answer that says nothing more.
 * @example
 * readErrorCode({ status: 401, body: { code: 'INVALID_EMAIL_OR_PASSWORD' } });
 * // 'INVALID_EMAIL_OR_PASSWORD'
 * readErrorCode({ status: 429, body: { message: 'Too many requests.' } }); // 'TOO_MANY_REQUESTS'
 */
export function readErrorCode({ status, body }) {
  const code = body?.code;
  const hasCode = typeof code === 'string' && code !== '';
  if (hasCode) return code;
  if (status === HTTP_STATUSES.tooManyRequests) return ACCOUNT_ERROR_CODES.tooManyRequests;
  if (status === HTTP_STATUSES.unauthorized) return ACCOUNT_ERROR_CODES.unauthorized;
  return ACCOUNT_ERROR_CODES.server;
}

/**
 * Reads the seconds that the rate limit gives in `X-Retry-After`.
 *
 * @param {Headers | null | undefined} headers The headers of the answer.
 * @returns {number | null} A whole number of seconds, 0 or more, or `null` when the header is
 *   missing or is not a number.
 * @example
 * readRetryAfterS(new Headers({ 'X-Retry-After': '720' })); // 720
 */
export function readRetryAfterS(headers) {
  const text = headers?.get?.(RETRY_AFTER_HEADER) ?? null;
  if (text === null || text.trim() === '') return null;
  const seconds = Number(text);
  const isDuration = Number.isFinite(seconds) && seconds >= 0;
  return isDuration ? Math.ceil(seconds) : null;
}

/**
 * Reads the JSON body of an answer of the API.
 *
 * @param {Response} response The answer.
 * @returns {Promise<unknown>} The body, or `null` when it is empty or not JSON, as the page of an
 *   error of the host may be.
 */
export async function readJsonBody(response) {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

/**
 * Builds the error of an answer of the API that did not succeed.
 *
 * @param {object} params
 * @param {Response} params.response The answer.
 * @param {unknown} params.body Its JSON body, `null` when it had none.
 * @returns {AccountRequestError} The error, with its code, its status and the seconds of the rate
 *   limit.
 */
export function toAccountRequestError({ response, body }) {
  return new AccountRequestError({
    code: readErrorCode({ status: response.status, body }),
    status: response.status,
    retryAfterS: readRetryAfterS(response.headers),
  });
}

/**
 * Tells whether an error of a request of the accounts has a code.
 *
 * @param {object} params
 * @param {unknown} params.error The error, as a request or a mutation gives it.
 * @param {string} params.code One of `ACCOUNT_ERROR_CODES`.
 * @returns {boolean} Whether it is an `AccountRequestError` of that code.
 */
export function hasErrorCode({ error, code }) {
  return error instanceof AccountRequestError && error.code === code;
}

/**
 * Tells whether an error of a request of the accounts says that this browser has no session, as
 * after it expired.
 *
 * @param {unknown} error The error of a request.
 * @returns {boolean} Whether the API answered 401.
 */
export function isSessionMissing(error) {
  return error instanceof AccountRequestError && error.status === HTTP_STATUSES.unauthorized;
}

/**
 * Tells whether an error of a request of the accounts says that the session of this browser is no
 * longer the one that the app knows: it ended, or another player signed in.
 *
 * @param {unknown} error The error of a request.
 * @returns {boolean} Whether the app must read the account again.
 */
export function isOfAnotherSession(error) {
  const isAnotherPlayer = hasErrorCode({ error, code: ACCOUNT_ERROR_CODES.otherAccount });
  return isSessionMissing(error) || isAnotherPlayer;
}

/**
 * Words the wait that the rate limit asks for, in whole minutes rounded up.
 *
 * @param {unknown} retryAfterS The seconds that the API gave, `null` when it gave none.
 * @returns {string} The message, such as « Trop d’essais. Réessayez dans 12 minutes. », or one
 *   without a delay when the seconds are missing.
 * @example
 * formatTooManyRequests(60); // 'Trop d’essais. Réessayez dans 1 minute.'
 */
export function formatTooManyRequests(retryAfterS) {
  const isDelay =
    typeof retryAfterS === 'number' && Number.isFinite(retryAfterS) && retryAfterS > 0;
  if (!isDelay) return ACCOUNT_MESSAGES.tooManyRequestsSoon;
  const minutes = Math.ceil(retryAfterS / SECONDS_PER_MINUTE);
  const unit = minutes === 1 ? 'minute' : 'minutes';
  return `${ACCOUNT_MESSAGES.tooManyRequestsStart} ${minutes}\u00a0${unit}.`;
}

/**
 * Gives the French message of an error of the accounts that concerns the whole form rather than one
 * field: the wrong password, the rate limit, an expired link, the network or the server.
 *
 * @param {unknown} error The error of a request.
 * @returns {string} The message; that of the server for any code it does not know.
 */
export function getAccountErrorMessage(error) {
  const code = error instanceof AccountRequestError ? error.code : ACCOUNT_ERROR_CODES.server;
  switch (code) {
    case ACCOUNT_ERROR_CODES.invalidCredentials:
      return ACCOUNT_MESSAGES.invalidCredentials;
    case ACCOUNT_ERROR_CODES.tooManyRequests:
      return formatTooManyRequests(error.retryAfterS);
    case ACCOUNT_ERROR_CODES.invalidToken:
    case ACCOUNT_ERROR_CODES.tokenExpired:
      return ACCOUNT_MESSAGES.linkExpired;
    case ACCOUNT_ERROR_CODES.network:
      return ACCOUNT_MESSAGES.network;
    default:
      return ACCOUNT_MESSAGES.server;
  }
}
