import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useSyncExternalStore } from 'react';
import { fetchAccount } from '../../api.js';
import { ACCOUNT_QUERY_KEY } from '../../constants.js';
import { syncRecordStore } from '../../settings-sync/store.js';
import { withChanges } from '../../settings-sync/utils.js';
import { signedInStore } from '../../store.js';
import { getAccountState } from './utils.js';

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

/**
 * Tells who plays: a visitor, or the signed-in player with the account that `GET /api/me` gives,
 * which TanStack Query keeps for every screen (docs/architecture/web-app.md). The app asks
 * the API only while this browser remembers a session, so a visitor sends no request. It renders
 * again on a sign-in or a sign-out, in this tab or another one. It needs a `QueryClientProvider`
 * around it, as `App` gives.
 *
 * @returns {import('./utils.js').AccountState} The status and the account.
 * @example
 * const { status, account } = useAccount();
 */
export function useAccount() {
  const queryClient = useQueryClient();
  const isSignedIn = useSyncExternalStore(signedInStore.subscribe, signedInStore.getState);
  const { data } = useQuery({
    queryKey: ACCOUNT_QUERY_KEY,
    queryFn: loadAccount,
    enabled: isSignedIn,
  });

  // The account of a session that ended never shows again, even for the next sign-in.
  useEffect(() => {
    if (!isSignedIn) queryClient.removeQueries({ queryKey: ACCOUNT_QUERY_KEY });
  }, [isSignedIn, queryClient]);

  return getAccountState({ isSignedIn, data });
}
