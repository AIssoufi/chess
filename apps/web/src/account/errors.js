/**
 * @typedef {object} AccountRequestErrorParams
 * @property {string} code The code of the error, one of `ACCOUNT_ERROR_CODES` or another code that
 *   the API answered.
 * @property {number | null} [status] The HTTP status of the answer, `null` when none came.
 * @property {number | null} [retryAfterS] The seconds until the rate limit lets the request through
 *   again, given with a 429, `null` otherwise.
 */

/**
 * The error of a request of the accounts that did not succeed: refused by the API, or without an
 * answer. The screens turn its `code` into a French message.
 */
export class AccountRequestError extends Error {
  /** @param {AccountRequestErrorParams} params */
  constructor({ code, status = null, retryAfterS = null }) {
    super(`The request of the accounts failed: ${code}.`);
    this.name = 'AccountRequestError';
    /** The code of the error, one of `ACCOUNT_ERROR_CODES` or another code of the API. */
    this.code = code;
    /** The HTTP status of the answer, `null` when none came. */
    this.status = status;
    /** The seconds until the rate limit lets the request through again, or `null`. */
    this.retryAfterS = retryAfterS;
  }
}
