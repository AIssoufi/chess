import { focusManager, onlineManager, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { settingsStore } from '../../../settings/store.js';
import { ACCOUNT_STATUSES } from '../../constants.js';
import { getSettingsSync } from '../../settings-sync/sync.js';
import { useAccount } from '../useAccount/useAccount.js';

/**
 * Keeps the settings of a signed-in player the same on this device and in the account
 * (docs/accounts.md, « The settings »): the device takes those of the account each time the API
 * gives it, and the account takes each change that the player makes here. A change that did not
 * reach the account is sent again when the network or the player comes back. A visitor sends
 * nothing. Mounted once, in `AppShell`; it needs a `QueryClientProvider` around it.
 */
export function useSettingsSync() {
  const queryClient = useQueryClient();
  const { status, account } = useAccount();
  const sync = getSettingsSync({ queryClient });
  const isVisitor = status === ACCOUNT_STATUSES.visitor;

  useEffect(() => settingsStore.subscribeToUpdates(sync.takeChanges), [sync]);

  useEffect(() => {
    if (account !== null) sync.takeAccount(account);
  }, [account, sync]);

  // It leaves the record of the device as it is: the tab where the session ended already wrote it,
  // and this one may hear of that end once the next session has started.
  useEffect(() => {
    if (isVisitor) sync.leaveSession();
  }, [isVisitor, sync]);

  useEffect(() => {
    /** @param {boolean} isBack Whether the network, or the page on the screen, is back. */
    const sendAgain = (isBack) => {
      if (isBack) sync.send();
    };
    const unsubscribes = [onlineManager.subscribe(sendAgain), focusManager.subscribe(sendAgain)];
    return () => {
      for (const unsubscribe of unsubscribes) unsubscribe();
    };
  }, [sync]);
}
