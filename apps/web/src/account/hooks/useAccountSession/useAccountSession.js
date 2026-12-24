import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useMemo } from 'react';
import { ACCOUNT_QUERY_KEY } from '../../constants.js';
import { syncRecordStore } from '../../settings-sync/store.js';
import { signedInStore } from '../../store.js';

/**
 * @typedef {object} AccountSession
 * @property {() => void} startSession Tells the app that a session started, after a sign-in, a
 *   sign-up or the link of a confirmation e-mail: it reads the account again.
 * @property {() => void} endSession Tells the app that the session ended, after a sign-out or a new
 *   password: every screen shows a visitor again, and the device forgets whose settings it shows.
 */

/**
 * Gives the functions that start and end the session of this browser in the app, once the API has
 * started or ended it. It needs a `QueryClientProvider` around it, as `App` gives.
 *
 * @returns {AccountSession} The functions.
 * @example
 * const { startSession } = useAccountSession();
 * await signIn({ email, password });
 * startSession();
 */
export function useAccountSession() {
  const queryClient = useQueryClient();

  const startSession = useCallback(() => {
    signedInStore.set(true);
    // Forgets the account read before, and reads it again where a screen shows it, such as a
    // browser that already remembered a session.
    queryClient.resetQueries({ queryKey: ACCOUNT_QUERY_KEY });
  }, [queryClient]);

  const endSession = useCallback(() => {
    signedInStore.set(false);
    syncRecordStore.forget();
    queryClient.removeQueries({ queryKey: ACCOUNT_QUERY_KEY });
  }, [queryClient]);

  return useMemo(() => ({ startSession, endSession }), [startSession, endSession]);
}
