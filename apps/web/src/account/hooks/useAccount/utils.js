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

/**
 * @typedef {object} WaitForMomentParams
 * @property {number} limitMs How long to wait at most, in milliseconds; `Infinity` for no limit.
 * @property {(onMoment: () => void) => () => void} subscribe Calls back at the moment to wait for,
 *   and gives what stops the calls.
 * @property {AbortSignal} signal What ends the wait when nobody needs the answer any more.
 */

/**
 * Waits for a moment, or until the limit.
 *
 * @param {WaitForMomentParams} params
 * @returns {Promise<void>} It never fails, and leaves no timer nor listener behind it.
 */
function waitForMoment({ limitMs, subscribe, signal }) {
  return new Promise((resolve) => {
    const end = () => {
      clearTimeout(timer);
      unsubscribe();
      signal.removeEventListener('abort', end);
      resolve();
    };
    const hasLimit = Number.isFinite(limitMs);
    const timer = hasLimit ? setTimeout(end, limitMs) : undefined;
    const unsubscribe = subscribe(end);
    signal.addEventListener('abort', end);
  });
}

/**
 * @template T
 * @typedef {object} AskPatientlyParams
 * @property {() => Promise<T>} ask Sends the request.
 * @property {readonly number[]} delaysMs How long to wait after each request that failed, in
 *   milliseconds; the failure that follows the last delay is the result.
 * @property {() => boolean} canAsk Whether a request may leave now. What makes it `true` again is a
 *   moment of `subscribeToRestart`.
 * @property {(onRestart: () => void) => () => void} subscribeToRestart Calls back at each moment
 *   that gives the request a new chance, and gives what stops the calls.
 * @property {() => AbortSignal} getSignal Gives the signal that tells that nobody needs the answer
 *   any more. It is only called once there is something to wait for, or a request failed.
 */

/**
 * Sends a request again when it fails: one at a time, a limited number of times, and never while
 * `canAsk` says no. A moment that gives it a new chance starts the series of delays again: the next
 * request leaves at once, or once the first delay has passed since the last failure, so that many
 * such moments in a row do not make as many requests.
 *
 * @template T
 * @param {AskPatientlyParams<T>} params
 * @returns {Promise<T>} The first answer.
 * @throws {unknown} The last failure when no request is left, or the reason of the signal.
 */
export async function askPatiently({ ask, delaysMs, canAsk, subscribeToRestart, getSignal }) {
  let failureCount = 0;
  let failedAtMs = -Infinity;
  const unsubscribe = subscribeToRestart(() => {
    failureCount = 0;
  });

  const getWaitMs = () => {
    if (!canAsk()) return Infinity;
    const delayMs = delaysMs[Math.max(failureCount - 1, 0)] ?? 0;
    return failedAtMs + delayMs - performance.now();
  };

  const waitForTurn = async () => {
    let waitMs = getWaitMs();
    while (waitMs > 0) {
      const signal = getSignal();
      signal.throwIfAborted();
      await waitForMoment({ limitMs: waitMs, subscribe: subscribeToRestart, signal });
      signal.throwIfAborted();
      waitMs = getWaitMs();
    }
  };

  try {
    for (;;) {
      // Without a wait, the request leaves at once, before the caller goes on.
      const mustWait = getWaitMs() > 0;
      if (mustWait) await waitForTurn();
      try {
        return await ask();
      } catch (error) {
        failureCount += 1;
        failedAtMs = performance.now();
        const isLastRequest = failureCount > delaysMs.length;
        if (isLastRequest || getSignal().aborted) throw error;
      }
    }
  } finally {
    unsubscribe();
  }
}
