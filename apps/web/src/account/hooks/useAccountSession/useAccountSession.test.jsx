import { useQueryClient } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ACCOUNT_DATA_QUERY_KEY, SIGNED_IN_STORAGE_KEY } from '../../constants.js';
import { syncRecordStore } from '../../settings-sync/store.js';
import { signedInStore } from '../../store.js';
import {
  createAccountWrapper,
  markSignedIn,
  resetAccountState,
  stubAccountApi,
} from '../../test-utils.js';
import { useAccount } from '../useAccount/useAccount.js';
import { useAccountSession } from './useAccountSession.js';

/** The two accounts that sign in one after the other. */
const FIRST_ACCOUNT = Object.freeze({ id: 'user-1', email: 'adam@exemple.fr', pseudo: 'Issoufi' });
const SECOND_ACCOUNT = Object.freeze({ id: 'user-2', email: 'eve@exemple.fr', pseudo: 'Eve' });

/** The session and the account, as a screen and the header read them together. */
function useSessionAndAccount() {
  return { session: useAccountSession(), account: useAccount() };
}

afterEach(() => {
  resetAccountState();
  vi.unstubAllGlobals();
});

describe('useAccountSession', () => {
  it('keeps the same functions from one render to the next', () => {
    const { result, rerender } = renderHook(useAccountSession, {
      wrapper: createAccountWrapper(),
    });
    const first = result.current;

    rerender();

    expect(result.current).toBe(first);
  });

  it('starts a session that reads the account, then ends it', async () => {
    stubAccountApi({ '/api/me': { body: FIRST_ACCOUNT } });
    const { result } = renderHook(useSessionAndAccount, { wrapper: createAccountWrapper() });

    act(() => result.current.session.startSession());
    expect(localStorage.getItem(SIGNED_IN_STORAGE_KEY)).toBe('true');
    await waitFor(() => expect(result.current.account.account).toEqual(FIRST_ACCOUNT));

    act(() => result.current.session.endSession());
    expect(localStorage.getItem(SIGNED_IN_STORAGE_KEY)).toBeNull();
    expect(result.current.account).toEqual({ status: 'visitor', account: null });
  });

  it('forgets what belongs to the account with its session', () => {
    const { result } = renderHook(
      () => ({ session: useAccountSession(), queryClient: useQueryClient() }),
      { wrapper: createAccountWrapper() }
    );
    const { session, queryClient } = result.current;
    const gamesKey = [...ACCOUNT_DATA_QUERY_KEY, 'games', FIRST_ACCOUNT.id];
    queryClient.setQueryData(gamesKey, ['game-1']);

    act(() => session.endSession());

    expect(queryClient.getQueryData(gamesKey)).toBeUndefined();
  });

  describe('with changes of settings that the account has not received', () => {
    const WAITING = Object.freeze({ accountId: 'user-1', changes: { theme: 'dark' } });
    const NOTHING = Object.freeze({ accountId: null, changes: {} });

    it.each([
      ['forgets them after a sign-out', undefined, NOTHING],
      ['forgets them without the option', {}, NOTHING],
      ['keeps them for the account after a new password', { keepsChanges: true }, WAITING],
    ])('%s', (_, params, expected) => {
      const { result } = renderHook(useAccountSession, { wrapper: createAccountWrapper() });
      syncRecordStore.follow(WAITING.accountId);
      syncRecordStore.add(WAITING.changes);

      act(() => result.current.endSession(params));

      expect(syncRecordStore.read()).toEqual(expected);
    });

    it.each([
      ['a sign-out', {}, NOTHING],
      ['a new password', { keepsChanges: true }, WAITING],
    ])('has written them once the other tabs hear of %s', (_, params, expected) => {
      const { result } = renderHook(useAccountSession, { wrapper: createAccountWrapper() });
      markSignedIn();
      syncRecordStore.follow(WAITING.accountId);
      syncRecordStore.add(WAITING.changes);
      const heard = [];
      const unsubscribe = signedInStore.subscribe(() => heard.push(syncRecordStore.read()));

      act(() => result.current.endSession(params));
      unsubscribe();

      expect(heard).toEqual([expected]);
    });

    it('forgets the account after a new password when nothing waits', () => {
      const { result } = renderHook(useAccountSession, { wrapper: createAccountWrapper() });
      syncRecordStore.follow('user-1');

      act(() => result.current.endSession({ keepsChanges: true }));

      expect(syncRecordStore.read()).toEqual(NOTHING);
    });
  });

  it('reads the account again at a new sign-in over a session', async () => {
    const fetchStub = stubAccountApi({ '/api/me': { body: FIRST_ACCOUNT } });
    const { result } = renderHook(useSessionAndAccount, { wrapper: createAccountWrapper() });
    act(() => result.current.session.startSession());
    await waitFor(() => expect(result.current.account.account).toEqual(FIRST_ACCOUNT));

    fetchStub.mockImplementation(async () => Response.json(SECOND_ACCOUNT));
    act(() => result.current.session.startSession());

    await waitFor(() => expect(result.current.account.account).toEqual(SECOND_ACCOUNT));
    expect(fetchStub).toHaveBeenCalledTimes(2);
  });
});
