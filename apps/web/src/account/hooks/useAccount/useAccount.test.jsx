import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SIGNED_IN_STORAGE_KEY } from '../../constants.js';
import { syncRecordStore } from '../../settings-sync/store.js';
import { signedInStore } from '../../store.js';
import {
  createAccountWrapper,
  jsonResponse,
  markSignedIn,
  resetAccountState,
  stubAccountApi,
} from '../../test-utils.js';
import { useAccountSession } from '../useAccountSession/useAccountSession.js';
import { useAccount } from './useAccount.js';

/** An account as `GET /api/me` gives it. */
const ACCOUNT = Object.freeze({ id: 'user-1', email: 'adam@exemple.fr', pseudo: 'Issoufi' });

afterEach(() => {
  resetAccountState();
  vi.unstubAllGlobals();
});

describe('useAccount', () => {
  it('names a visitor without asking the API', () => {
    const fetchStub = stubAccountApi();

    const { result } = renderHook(useAccount, { wrapper: createAccountWrapper() });

    expect(result.current).toEqual({ status: 'visitor', account: null });
    expect(fetchStub).not.toHaveBeenCalled();
  });

  it('waits for the API, then gives the account of a session', async () => {
    stubAccountApi({ '/api/me': { body: ACCOUNT } });
    markSignedIn();

    const { result } = renderHook(useAccount, { wrapper: createAccountWrapper() });

    expect(result.current.status).toBe('pending');
    await waitFor(() => expect(result.current).toEqual({ status: 'signedIn', account: ACCOUNT }));
  });

  it('gives the settings that this device changed before it asked, not yet received', async () => {
    const account = { ...ACCOUNT, settings: { theme: 'light', showCoordinates: true } };
    stubAccountApi({ '/api/me': { body: account } });
    markSignedIn();
    syncRecordStore.follow(ACCOUNT.id);
    syncRecordStore.add({ theme: 'dark' });

    const { result } = renderHook(useAccount, { wrapper: createAccountWrapper() });

    await waitFor(() =>
      expect(result.current.account?.settings).toEqual({ theme: 'dark', showCoordinates: true })
    );
  });

  it('leaves out the changes that wait for another account', async () => {
    const account = { ...ACCOUNT, settings: { theme: 'light' } };
    stubAccountApi({ '/api/me': { body: account } });
    markSignedIn();
    syncRecordStore.follow('user-2');
    syncRecordStore.add({ theme: 'dark' });

    const { result } = renderHook(useAccount, { wrapper: createAccountWrapper() });

    await waitFor(() => expect(result.current).toEqual({ status: 'signedIn', account }));
  });

  it('forgets a session that the API no longer knows', async () => {
    stubAccountApi({ '/api/me': { status: 401, body: { code: 'UNAUTHORIZED' } } });
    markSignedIn();

    const { result } = renderHook(useAccount, { wrapper: createAccountWrapper() });

    await waitFor(() => expect(result.current.status).toBe('visitor'));
    expect(localStorage.getItem(SIGNED_IN_STORAGE_KEY)).toBeNull();
  });

  it.each([
    ['keeps the changes that wait for', { theme: 'dark' }, ACCOUNT.id],
    ['forgets, when nothing waits,', {}, null],
  ])('%s the account of a session that ended', async (_, changes, accountId) => {
    stubAccountApi({ '/api/me': { status: 401, body: { code: 'UNAUTHORIZED' } } });
    markSignedIn();
    syncRecordStore.follow(ACCOUNT.id);
    syncRecordStore.add(changes);

    const { result } = renderHook(useAccount, { wrapper: createAccountWrapper() });

    await waitFor(() => expect(result.current.status).toBe('visitor'));
    expect(syncRecordStore.read()).toEqual({ accountId, changes });
  });

  describe('with a 401 that comes late', () => {
    /** The answer of the API without a session. */
    const NO_SESSION = Object.freeze({ status: 401, body: { code: 'UNAUTHORIZED' } });

    /** Makes the first request wait; the API gives the account to the next ones. */
    const holdFirstRequest = () => {
      let answerFirst;
      const fetchStub = stubAccountApi({ '/api/me': { body: ACCOUNT } });
      fetchStub.mockImplementationOnce(() => new Promise((resolve) => (answerFirst = resolve)));
      return { fetchStub, answerFirst: (response) => answerFirst(jsonResponse(response)) };
    };

    /** Reads the account in the app that also starts and ends the sessions. */
    const renderAccountAndSession = () =>
      renderHook(() => ({ ...useAccount(), session: useAccountSession() }), {
        wrapper: createAccountWrapper(),
      });

    it('keeps the session that another tab started meanwhile', async () => {
      const { answerFirst } = holdFirstRequest();
      markSignedIn();
      const { result } = renderHook(useAccount, { wrapper: createAccountWrapper() });

      await act(async () => answerFirst(NO_SESSION));

      await waitFor(() => expect(result.current).toEqual({ status: 'signedIn', account: ACCOUNT }));
      expect(localStorage.getItem(SIGNED_IN_STORAGE_KEY)).toBe('true');
    });

    it('keeps the session that this tab started meanwhile, without asking again', async () => {
      const { fetchStub, answerFirst } = holdFirstRequest();
      markSignedIn();
      const { result } = renderAccountAndSession();
      act(() => result.current.session.startSession());
      await waitFor(() => expect(result.current.account).toEqual(ACCOUNT));

      await act(async () => answerFirst(NO_SESSION));

      expect(result.current.status).toBe('signedIn');
      expect(localStorage.getItem(SIGNED_IN_STORAGE_KEY)).toBe('true');
      expect(fetchStub).toHaveBeenCalledTimes(2);
    });

    it('keeps the session that this tab started while it asked again', async () => {
      const answers = [];
      const hold = () => new Promise((resolve) => answers.push(resolve));
      const fetchStub = stubAccountApi({ '/api/me': { body: ACCOUNT } });
      fetchStub.mockImplementationOnce(hold).mockImplementationOnce(hold);
      markSignedIn();
      const { result } = renderAccountAndSession();
      await act(async () => answers[0](jsonResponse(NO_SESSION)));
      expect(answers).toHaveLength(2);

      act(() => result.current.session.startSession());
      await waitFor(() => expect(result.current.account).toEqual(ACCOUNT));
      await act(async () => answers[1](jsonResponse(NO_SESSION)));

      expect(result.current.status).toBe('signedIn');
      expect(localStorage.getItem(SIGNED_IN_STORAGE_KEY)).toBe('true');
    });
  });

  it('stays pending while the API fails, and keeps the session', async () => {
    stubAccountApi({ '/api/me': { status: 503, body: { code: 'ACCOUNTS_UNAVAILABLE' } } });
    markSignedIn();

    const { result } = renderHook(useAccount, { wrapper: createAccountWrapper() });

    await act(async () => {});
    expect(result.current.status).toBe('pending');
    expect(localStorage.getItem(SIGNED_IN_STORAGE_KEY)).toBe('true');
  });

  it('turns into a visitor at a sign-out, and never shows the old account again', async () => {
    const fetchStub = stubAccountApi({ '/api/me': { body: ACCOUNT } });
    markSignedIn();
    const { result } = renderHook(useAccount, { wrapper: createAccountWrapper() });
    await waitFor(() => expect(result.current.status).toBe('signedIn'));

    act(() => signedInStore.set(false));
    expect(result.current).toEqual({ status: 'visitor', account: null });

    fetchStub.mockClear();
    act(() => signedInStore.set(true));
    expect(result.current.status).toBe('pending');
    await waitFor(() => expect(result.current.status).toBe('signedIn'));
    expect(fetchStub).toHaveBeenCalledTimes(1);
  });
});
