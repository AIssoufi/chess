import { settingsStore } from '../../settings/store.js';
import { changeAccountSettings } from '../api.js';
import { ACCOUNT_QUERY_KEY } from '../constants.js';
import { AccountRequestError } from '../errors.js';
import { signedInStore } from '../store.js';
import { isOfAnotherSession } from '../utils.js';
import { SIGN_OUT_SEND_LIMIT_MS } from './constants.js';
import { syncRecordStore } from './store.js';
import { getSettingsToGive, getSettingsToShow, hasSettings } from './utils.js';

/**
 * @typedef {object} SettingsSync
 * @property {(account: import('../api.js').Account) => void} takeAccount Shows the settings that
 *   the account keeps, then gives it those that it misses.
 * @property {(changes: Partial<import('../../settings/types.js').Settings>) => void} takeChanges
 *   Gives the account the changes that the player just made on this device, while signed in.
 * @property {() => Promise<void>} send Sends what the account has not received, after the request
 *   still on its way if there is one. What the API did not take, as without network, waits for the
 *   next call. When the API never gave the account, it is asked again first: `takeAccount` then
 *   sends what waits for it.
 * @property {() => Promise<void>} sendBeforeSignOut Sends what the account has not received while
 *   the session still allows it. It never fails and never lasts more than
 *   `SIGN_OUT_SEND_LIMIT_MS`, so that nothing holds the sign-out, and it is done at once when
 *   nothing waits.
 * @property {() => void} leaveSession Ignores the answers still on their way, once the session that
 *   asked for them ended or another one started: they say nothing of the next player, whose changes
 *   do not wait for them either.
 */

/**
 * The requests of one session, in this tab: the next session has its own.
 *
 * @typedef {object} SessionRequests
 * @property {Promise<void> | null} sending The requests at work, which the calls of `send` share.
 * @property {boolean} isAsked Whether `send` was called since the last request was built, which may
 *   miss a change.
 */

/** @returns {SessionRequests} The requests of a session that sent none. */
const createSessionRequests = () => ({ sending: null, isAsked: false });

/**
 * Creates what keeps the settings of this device and those of the account of the player the same
 * (docs/accounts.md, « The settings »). The device shows a change at once and remembers it until
 * the account has received it, so that a change made without network is neither lost nor undone by
 * the older value of the account.
 *
 * @param {object} params
 * @param {import('@tanstack/react-query').QueryClient} params.queryClient The client that keeps
 *   the account that the API gave.
 * @returns {SettingsSync} The functions to call when the account, the settings or the session
 *   change.
 */
export function createSettingsSync({ queryClient }) {
  /** The requests of the session that goes on: those of a session that was left are other ones. */
  let current = createSessionRequests();

  /**
   * Reads the account that the record is about, once the API gave it with its settings.
   *
   * @returns {import('../api.js').Account | null} The account, `null` when nothing can be sent.
   */
  const readFollowedAccount = () => {
    const account = queryClient.getQueryData(ACCOUNT_QUERY_KEY);
    const isFollowed =
      signedInStore.getState() &&
      hasSettings(account) &&
      syncRecordStore.read().accountId === account.id;
    return isFollowed ? account : null;
  };

  /**
   * Keeps the account that a change answered with, unless the player left it meanwhile. It is newer
   * than the one that a request still on its way would give, so that request is cancelled, but never
   * the one that reads the account of another player.
   *
   * @param {import('../api.js').Account} account The answer.
   */
  const keepAnswer = async (account) => {
    const isStillFollowed = () => hasSettings(account) && readFollowedAccount()?.id === account.id;
    if (!isStillFollowed()) return;
    await queryClient.cancelQueries({ queryKey: ACCOUNT_QUERY_KEY });
    if (isStillFollowed()) queryClient.setQueryData(ACCOUNT_QUERY_KEY, account);
  };

  /**
   * Sends the changes that wait, and the settings that the account misses, if there are any.
   *
   * @param {SessionRequests} requests The requests of the session that sends them.
   */
  const sendOnce = async (requests) => {
    const account = readFollowedAccount();
    if (account === null) return;

    const { changes } = syncRecordStore.read();
    const initialSettings = getSettingsToGive({
      accountSettings: account.settings,
      changes,
      settings: settingsStore.getState().settings,
    });
    const hasNothingToSend = Object.keys({ ...changes, ...initialSettings }).length === 0;
    if (hasNothingToSend) return;

    const answer = await changeAccountSettings({
      accountId: account.id,
      settings: changes,
      initialSettings,
    });
    const isSessionLeft = requests !== current;
    if (isSessionLeft) return;
    syncRecordStore.remove({ accountId: account.id, received: changes });
    await keepAnswer(answer);
  };

  /**
   * Sends once; what the API does not take stays in the record.
   *
   * @param {SessionRequests} requests The requests of the session that sends.
   */
  const trySending = async (requests) => {
    try {
      await sendOnce(requests);
    } catch (error) {
      if (!(error instanceof AccountRequestError)) throw error;
      // The account is read again, which tells the app that the session ended or is another one.
      const isAccountStale = isOfAnotherSession(error) && requests === current;
      if (isAccountStale) queryClient.invalidateQueries({ queryKey: ACCOUNT_QUERY_KEY });
    }
  };

  /**
   * Sends one request after the other, as long as a change may be missing from the last one and the
   * session goes on.
   *
   * @param {SessionRequests} requests The requests of the session that sends.
   */
  const sendAll = async (requests) => {
    try {
      while (requests.isAsked && requests === current) {
        requests.isAsked = false;
        await trySending(requests);
      }
    } finally {
      requests.sending = null;
    }
  };

  /**
   * Asks the API for the account of the session when it never gave it, as after an opening without
   * network. There is one reading at a time: TanStack Query joins the one at work, which hears of
   * the same moments by itself, and it asks nothing for a visitor, whose query is disabled.
   */
  const askMissingAccount = () => {
    const isMissing = queryClient.getQueryData(ACCOUNT_QUERY_KEY) === undefined;
    if (isMissing) queryClient.refetchQueries({ queryKey: ACCOUNT_QUERY_KEY });
  };

  const send = () => {
    askMissingAccount();
    current.isAsked = true;
    current.sending ??= sendAll(current);
    return current.sending;
  };

  const sendBeforeSignOut = async () => {
    const hasChanges = Object.keys(syncRecordStore.read().changes).length > 0;
    const isWaiting = hasChanges || current.sending !== null;
    if (!isWaiting) return;

    let timer;
    const limit = new Promise((resolve) => {
      timer = setTimeout(resolve, SIGN_OUT_SEND_LIMIT_MS);
    });
    // `allSettled`, since a failure of the sending does not hold the sign-out either.
    await Promise.race([Promise.allSettled([send()]), limit]);
    clearTimeout(timer);
  };

  const takeAccount = (account) => {
    syncRecordStore.follow(account.id);
    if (!hasSettings(account)) return;
    const { changes } = syncRecordStore.read();
    settingsStore.adopt(getSettingsToShow({ accountSettings: account.settings, changes }));
    send();
  };

  const takeChanges = (changes) => {
    if (!signedInStore.getState()) return;
    syncRecordStore.add(changes);
    send();
  };

  const leaveSession = () => {
    current = createSessionRequests();
  };

  return { takeAccount, takeChanges, send, sendBeforeSignOut, leaveSession };
}

/**
 * @type {WeakMap<import('@tanstack/react-query').QueryClient, SettingsSync>} The one of each client,
 *   so of each app.
 */
const settingsSyncs = new WeakMap();

/**
 * Gives what keeps the settings of the app and those of the account the same: the same one to every
 * component of the app, so that the sign-out waits for the request that a change started.
 *
 * @param {object} params
 * @param {import('@tanstack/react-query').QueryClient} params.queryClient The client of the app.
 * @returns {SettingsSync} The functions of `createSettingsSync`.
 */
export function getSettingsSync({ queryClient }) {
  const known = settingsSyncs.get(queryClient);
  if (known !== undefined) return known;
  const created = createSettingsSync({ queryClient });
  settingsSyncs.set(queryClient, created);
  return created;
}
