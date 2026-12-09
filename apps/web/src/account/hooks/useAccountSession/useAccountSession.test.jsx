import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SIGNED_IN_STORAGE_KEY } from '../../constants.js';
import { createAccountWrapper, resetAccountState, stubAccountApi } from '../../test-utils.js';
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
