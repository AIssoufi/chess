import { settingsStore } from '../../settings/store.js';
import { changeAccountSettings } from '../api.js';
import { ACCOUNT_QUERY_KEY } from '../constants.js';
import { AccountRequestError } from '../errors.js';
import { signedInStore } from '../store.js';
import { isSessionMissing } from '../utils.js';
import { syncRecordStore } from './store.js';
import { getSettingsToGive, getSettingsToShow, hasSettings } from './utils.js';

/**
 * @typedef {object} SettingsSync
 * @property {(account: import('../api.js').Account) => void} takeAccount Shows the settings that
 *   the account keeps, then gives it those that it misses.
 * @property {(changes: Partial<import('../../settings/types.js').Settings>) => void} takeChanges
 *   Gives the account the changes that the player just made on this device, while signed in.
 * @property {() => Promise<void>} send Sends what the account has not received. What the API did
 *   not take, as without network, waits for the next call.
 * @property {() => void} close Follows no account any more, once the browser has no session.
 */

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
  let isSending = false;
  /** Whether `send` was called since the last request was built, which may miss a change. */
  let isAsked = false;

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
   * than the one that a request still on its way would give.
   *
   * @param {import('../api.js').Account} account The answer.
   */
  const keepAnswer = async (account) => {
    await queryClient.cancelQueries({ queryKey: ACCOUNT_QUERY_KEY });
    const isSameAccount = readFollowedAccount()?.id === account?.id;
    if (isSameAccount && hasSettings(account)) {
      queryClient.setQueryData(ACCOUNT_QUERY_KEY, account);
    }
  };

  /** Sends the changes that wait, and the settings that the account misses, if there are any. */
  const sendOnce = async () => {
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

    const answer = await changeAccountSettings({ settings: changes, initialSettings });
    syncRecordStore.remove({ accountId: account.id, received: changes });
    await keepAnswer(answer);
  };

  /** Sends once; what the API does not take stays in the record. */
  const trySending = async () => {
    try {
      await sendOnce();
    } catch (error) {
      if (!(error instanceof AccountRequestError)) throw error;
      // The account is read again, which tells the app that the session ended.
      if (isSessionMissing(error)) queryClient.invalidateQueries({ queryKey: ACCOUNT_QUERY_KEY });
    }
  };

  const send = async () => {
    isAsked = true;
    if (isSending) return;
    isSending = true;
    try {
      while (isAsked) {
        isAsked = false;
        await trySending();
      }
    } finally {
      isSending = false;
    }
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

  return { takeAccount, takeChanges, send, close: syncRecordStore.close };
}
