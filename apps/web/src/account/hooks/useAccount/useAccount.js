import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useSyncExternalStore } from 'react';
import { fetchAccount } from '../../api.js';
import { ACCOUNT_QUERY_KEY } from '../../constants.js';
import { syncRecordStore } from '../../settings-sync/store.js';
import { withChanges } from '../../settings-sync/utils.js';
import { signedInStore } from '../../store.js';
import { getAccountState } from './utils.js';

/**
 * Reads the account of the player, and forgets the session of this browser when the API says it
 * has none, as after it expired. The settings of the account hold the changes that this device had
 * not sent yet when it asked.
 *
 * @returns {Promise<import('../../api.js').Account | null>} The account, `null` without a session.
 */
async function loadAccount() {
  const record = syncRecordStore.read();
  const account = await fetchAccount();
  if (account === null) signedInStore.set(false);
  return withChanges({ account, record });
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
