import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useMemo } from 'react';
import { ACCOUNT_DATA_QUERY_KEY, ACCOUNT_QUERY_KEY } from '../../constants.js';
import { syncRecordStore } from '../../settings-sync/store.js';
import { getSettingsSync } from '../../settings-sync/sync.js';
import { signedInStore } from '../../store.js';

/**
 * @typedef {object} AccountSession
 * @property {() => void} startSession Tells the app that a session started, after a sign-in, a
 *   sign-up or the link of a confirmation e-mail: it reads the account again.
 * @property {(params?: { keepsChanges?: boolean }) => void} endSession Tells the app that the session
 *   ended: every screen shows a visitor again. After a sign-out, the default, the device forgets
 *   the account. With `keepsChanges`, after a new password, the changes of settings that the
 *   account has not received wait for its next sign-in, as after a session that expired.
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
    getSettingsSync({ queryClient }).leaveSession();
    // Before the app knows of the session, so that no change of its player goes to the last one.
    syncRecordStore.open();
    signedInStore.set(true);
    // Forgets the account read before, and reads it again where a screen shows it, such as a
    // browser that already remembered a session.
    queryClient.resetQueries({ queryKey: ACCOUNT_QUERY_KEY });
  }, [queryClient]);

  const endSession = useCallback(
    ({ keepsChanges = false } = {}) => {
      getSettingsSync({ queryClient }).leaveSession();
      if (keepsChanges) syncRecordStore.close();
      else syncRecordStore.forget();
      // Last, since the other tabs hear of the end at once: the record that they share is written.
      signedInStore.set(false);
      queryClient.removeQueries({ queryKey: ACCOUNT_QUERY_KEY });
      queryClient.removeQueries({ queryKey: ACCOUNT_DATA_QUERY_KEY });
    },
    [queryClient]
  );

  return useMemo(() => ({ startSession, endSession }), [startSession, endSession]);
}
