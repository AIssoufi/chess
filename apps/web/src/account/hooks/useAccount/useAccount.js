import { focusManager, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useSyncExternalStore } from 'react';
import {
  readOnlineStatus,
  subscribeToNetworkReturn,
} from '../../../hooks/useOnlineStatus/utils.js';
import { settingsStore } from '../../../settings/store.js';
import { fetchAccount } from '../../api.js';
import {
  ACCOUNT_DATA_QUERY_KEY,
  ACCOUNT_QUERY_KEY,
  ACCOUNT_RETRY_DELAYS_MS,
} from '../../constants.js';
import { syncRecordStore } from '../../settings-sync/store.js';
import { withChanges } from '../../settings-sync/utils.js';
import { signedInStore } from '../../store.js';
import { askPatiently, getAccountState } from './utils.js';

/**
 * Reads the account of the player. Its settings hold the changes that this device had not sent yet
 * when it asked.
 *
 * @returns {Promise<import('../../api.js').Account | null>} The account, `null` without a session.
 */
async function askAccount() {
  const record = syncRecordStore.read();
  const account = await fetchAccount();
  return withChanges({ account, record });
}

/**
 * Reads the account of the player, and forgets the session of this browser when the API says it
 * has none, as after it expired. The changes of settings that the account has not received wait for
 * its next sign-in.
 *
 * The API is asked again before the app believes it, since an answer that comes late may be about a
 * session that another tab replaced meanwhile. An answer to a request that was cancelled says
 * nothing either: this tab started or ended a session since then.
 *
 * @param {import('@tanstack/react-query').QueryFunctionContext} context The context of the query.
 *   Its `signal` is only read once the answer came: reading it before would make TanStack Query
 *   cancel the request each time the last component that reads the account unmounts.
 * @returns {Promise<import('../../api.js').Account | null>} The account, `null` without a session.
 */
async function loadAccount(context) {
  const account = await askAccount();
  if (account !== null || context.signal.aborted) return account;

  const confirmedAccount = await askAccount();
  const isSessionOver = confirmedAccount === null && !context.signal.aborted;
  if (isSessionOver) {
    syncRecordStore.close();
    signedInStore.set(false);
  }
  return confirmedAccount;
}

/** Tells whether the account may be asked for: the device has a network and shows the page. */
const canAskAccount = () => readOnlineStatus() && focusManager.isFocused();

/**
 * Calls a function at each moment when the account is worth asking for again: the network or the
 * page comes back, or the player changes a setting.
 *
 * @param {() => void} onMoment What to call, with no argument.
 * @returns {() => void} What stops the calls.
 */
function subscribeToAccountMoments(onMoment) {
  const unsubscribes = [
    subscribeToNetworkReturn(onMoment),
    focusManager.subscribe((isPageBack) => {
      if (isPageBack) onMoment();
    }),
    settingsStore.subscribeToUpdates(() => onMoment()),
  ];
  return () => {
    for (const unsubscribe of unsubscribes) unsubscribe();
  };
}

/**
 * Reads the account of the player once the device has a network and shows the page. An account that
 * the app does not know yet is asked for again after each of `ACCOUNT_RETRY_DELAYS_MS`; one that it
 * knows is not, since the screens have it. The `retry` of TanStack Query would not do: it believes
 * that a page opened without network has one, and goes on waiting when the network comes back.
 *
 * @param {import('@tanstack/react-query').QueryFunctionContext} context The context of the query.
 * @returns {Promise<import('../../api.js').Account | null>} The account, `null` without a session.
 */
function loadAccountPatiently(context) {
  const isMissing = context.client.getQueryData(ACCOUNT_QUERY_KEY) === undefined;
  return askPatiently({
    ask: () => loadAccount(context),
    delaysMs: isMissing ? ACCOUNT_RETRY_DELAYS_MS : [],
    canAsk: canAskAccount,
    subscribeToRestart: subscribeToAccountMoments,
    getSignal: () => context.signal,
  });
}

/**
 * @typedef {object} AccountReading
 * @property {import('./utils.js').AccountState} state Who plays, as `useAccount` tells it.
 * @property {Error | null} error Why the app does not know the account of the session, once it has
 *   stopped asking by itself; `null` for a visitor, for a known account and while it asks.
 * @property {() => Promise<unknown>} retry Asks for the account again.
 */

/**
 * Tells who plays, as `useAccount`, and what keeps the app from knowing it, for a screen that has
 * nothing to show without the account and so offers to ask again.
 *
 * @returns {AccountReading} Who plays, the error of the last reading and what reads it again.
 * @example
 * const { state, error, retry } = useAccountReading();
 */
export function useAccountReading() {
  const queryClient = useQueryClient();
  const isSignedIn = useSyncExternalStore(signedInStore.subscribe, signedInStore.getState);
  const { data, error, refetch } = useQuery({
    queryKey: ACCOUNT_QUERY_KEY,
    queryFn: loadAccountPatiently,
    enabled: isSignedIn,
  });

  // The account of a session that ended never shows again, even for the next sign-in, nor does
  // anything that belongs to it.
  useEffect(() => {
    if (isSignedIn) return;
    queryClient.removeQueries({ queryKey: ACCOUNT_QUERY_KEY });
    queryClient.removeQueries({ queryKey: ACCOUNT_DATA_QUERY_KEY });
  }, [isSignedIn, queryClient]);

  const isAccountMissing = isSignedIn && data === undefined;
  return {
    state: getAccountState({ isSignedIn, data }),
    error: isAccountMissing ? error : null,
    retry: refetch,
  };
}

/**
 * Tells who plays: a visitor, or the signed-in player with the account that `GET /api/me` gives,
 * which TanStack Query keeps for every screen (docs/architecture/web-app.md). The app asks
 * the API only while this browser remembers a session, so a visitor sends no request. When the API
 * does not give the account, the app asks a few times more by itself, then when `useSettingsSync`
 * says so; the player stays pending until then. It renders again on a sign-in or a sign-out, in
 * this tab or another one. It needs a `QueryClientProvider` around it, as `App` gives.
 *
 * @returns {import('./utils.js').AccountState} The status and the account.
 * @example
 * const { status, account } = useAccount();
 */
export function useAccount() {
  return useAccountReading().state;
}
