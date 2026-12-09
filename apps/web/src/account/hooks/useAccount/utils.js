import { ACCOUNT_STATUSES } from '../../constants.js';

/**
 * @typedef {object} AccountState
 * @property {'visitor' | 'pending' | 'signedIn'} status Whether the player is a visitor, signed in,
 *   or neither yet: the account is on its way, or the API did not answer.
 * @property {import('../../api.js').Account | null} account The account while signed in, `null`
 *   otherwise.
 */

/**
 * @typedef {object} AccountStateParams
 * @property {boolean} isSignedIn Whether this browser remembers a session.
 * @property {unknown} data The account that the API gave, `null` without a session, `undefined`
 *   until it answered.
 */

/**
 * Tells what the screens know of the player: a visitor while the browser remembers no session or
 * the API says it has none, signed in once the API gave the account, and pending in between, so
 * that a screen shows neither « Se connecter » nor the account until it knows.
 *
 * @param {AccountStateParams} params
 * @returns {AccountState} The status and the account.
 * @example
 * getAccountState({ isSignedIn: false, data: undefined }); // { status: 'visitor', account: null }
 */
export function getAccountState({ isSignedIn, data }) {
  const hasAccount = typeof data === 'object' && data !== null;
  if (isSignedIn !== true || data === null) {
    return { status: ACCOUNT_STATUSES.visitor, account: null };
  }
  if (!hasAccount) return { status: ACCOUNT_STATUSES.pending, account: null };
  return { status: ACCOUNT_STATUSES.signedIn, account: data };
}
