import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createQueryClient } from '../../App/utils.js';
import { DEFAULT_SETTINGS } from '../../settings/constants.js';
import { settingsStore } from '../../settings/store.js';
import { ACCOUNT_QUERY_KEY } from '../constants.js';
import { signedInStore } from '../store.js';
import {
  jsonResponse,
  markSignedIn,
  resetAccountState,
  stubAccountApi,
  stubSettingsApi,
} from '../test-utils.js';
import { SIGN_OUT_SEND_LIMIT_MS } from './constants.js';
import { syncRecordStore } from './store.js';
import { createSettingsSync, getSettingsSync } from './sync.js';

/** An account that keeps every setting of a first visit. */
const ACCOUNT = Object.freeze({
  id: 'a1',
  email: 'adam@exemple.fr',
  pseudo: 'Issoufi',
  settings: DEFAULT_SETTINGS,
});

let queryClient;
let sync;

/** Reads the settings that the device shows. */
const readShown = () => settingsStore.getState().settings;

/** Reads the changes that the device remembers for the account. */
const readWaiting = () => syncRecordStore.read().changes;

/**
 * Gives the app an account, as `useAccount` does once the API answered.
 *
 * @param {object} account The account.
 */
const receiveAccount = (account) => {
  queryClient.setQueryData(ACCOUNT_QUERY_KEY, account);
  sync.takeAccount(account);
};

/**
 * Changes settings as the player does: the device shows them, then the account takes them.
 *
 * @param {object} changes The changes.
 */
const changeSettings = (changes) => {
  settingsStore.update(changes);
  sync.takeChanges(changes);
};

/** Waits until the promises at work are settled, such as a call that has nothing to send. */
const settle = () => new Promise((resolve) => setTimeout(resolve));

/** Makes `fetch` wait: each request answers once the test calls its function. */
const holdRequests = () => {
  const answers = [];
  const fetchStub = vi.fn(() => new Promise((resolve) => answers.push(resolve)));
  vi.stubGlobal('fetch', fetchStub);
  return { answers, fetchStub };
};

beforeEach(() => {
  queryClient = createQueryClient();
  sync = createSettingsSync({ queryClient });
  markSignedIn();
  settingsStore.reload();
});

afterEach(() => {
  queryClient.clear();
  resetAccountState();
  settingsStore.reload();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('createSettingsSync', () => {
  describe('takeAccount', () => {
    it('shows the settings of the account, and sends nothing when it keeps them all', async () => {
      const api = stubSettingsApi(ACCOUNT);
      settingsStore.update({ autoQueen: true, showsCoordinates: false });

      receiveAccount({ ...ACCOUNT, settings: { ...DEFAULT_SETTINGS, theme: 'light' } });
      await sync.send();

      expect(readShown()).toEqual({ ...DEFAULT_SETTINGS, theme: 'light' });
      expect(api.fetchStub).not.toHaveBeenCalled();
    });

    it('gives the settings of the device to an account that keeps none', async () => {
      const api = stubSettingsApi({ ...ACCOUNT, settings: {} });
      const settings = { ...DEFAULT_SETTINGS, theme: 'light', autoQueen: true };
      settingsStore.update(settings);

      receiveAccount(api.account);

      await vi.waitFor(() => expect(api.account.settings).toEqual(settings));
      expect(readShown()).toEqual(settings);
      expect(api.readChanges()).toEqual([
        { accountId: 'a1', settings: {}, initialSettings: settings },
      ]);
    });

    it('shows the first-visit value of a setting that it cannot read, and leaves it', async () => {
      const settings = { ...DEFAULT_SETTINGS, theme: 'sepia', autoQueen: true };
      const api = stubSettingsApi({ ...ACCOUNT, settings });
      settingsStore.update({ theme: 'light' });

      receiveAccount(api.account);
      await sync.send();

      expect(readShown()).toEqual({ ...DEFAULT_SETTINGS, autoQueen: true });
      expect(api.readChanges()).toEqual([]);
    });

    it('keeps the settings of the device with an API that knows no settings', async () => {
      const olderAccount = { id: 'a1', email: 'adam@exemple.fr', pseudo: 'Issoufi' };
      const api = stubSettingsApi(olderAccount);
      settingsStore.update({ theme: 'light' });

      receiveAccount(olderAccount);
      changeSettings({ autoQueen: true });
      await sync.send();

      expect(readShown()).toEqual({ ...DEFAULT_SETTINGS, theme: 'light', autoQueen: true });
      expect(readWaiting()).toEqual({ autoQueen: true });
      expect(api.fetchStub).not.toHaveBeenCalled();
    });

    it('forgets the changes that waited for another account', async () => {
      const api = stubSettingsApi(ACCOUNT);
      syncRecordStore.follow('b2');
      syncRecordStore.add({ theme: 'light' });

      receiveAccount(ACCOUNT);
      await sync.send();

      expect(readShown()).toEqual(DEFAULT_SETTINGS);
      expect(api.readChanges()).toEqual([]);
    });
  });

  describe('takeChanges', () => {
    it('gives a change to the account, and to the screens that read it', async () => {
      const api = stubSettingsApi(ACCOUNT);
      receiveAccount(ACCOUNT);

      changeSettings({ theme: 'light' });

      await vi.waitFor(() => expect(readWaiting()).toEqual({}));
      expect(api.readChanges()).toEqual([
        { accountId: 'a1', settings: { theme: 'light' }, initialSettings: {} },
      ]);
      await vi.waitFor(() =>
        expect(queryClient.getQueryData(ACCOUNT_QUERY_KEY).settings.theme).toBe('light')
      );
    });

    it('records and sends nothing for a visitor', () => {
      const api = stubSettingsApi(ACCOUNT);
      signedInStore.set(false);

      changeSettings({ theme: 'light' });

      expect(readWaiting()).toEqual({});
      expect(api.fetchStub).not.toHaveBeenCalled();
    });

    it('keeps a change until the account is known, then sends it over the older value', async () => {
      const api = stubSettingsApi(ACCOUNT);

      changeSettings({ theme: 'light' });
      expect(api.fetchStub).not.toHaveBeenCalled();
      receiveAccount(ACCOUNT);

      expect(readShown().theme).toBe('light');
      await vi.waitFor(() => expect(api.account.settings.theme).toBe('light'));
    });

    it('sends the changes made during a request after it, the last value of each', async () => {
      const { answers, fetchStub } = holdRequests();
      receiveAccount(ACCOUNT);
      changeSettings({ theme: 'light' });
      await settle();

      changeSettings({ theme: 'dark' });
      changeSettings({ autoQueen: true });
      expect(fetchStub).toHaveBeenCalledTimes(1);
      const settings = { ...DEFAULT_SETTINGS, theme: 'light' };
      answers[0](jsonResponse({ body: { ...ACCOUNT, settings } }));

      await vi.waitFor(() => expect(fetchStub).toHaveBeenCalledTimes(2));
      expect(JSON.parse(fetchStub.mock.calls[1][1].body)).toEqual({
        accountId: 'a1',
        settings: { theme: 'dark', autoQueen: true },
        initialSettings: {},
      });
      expect(readShown()).toEqual({ ...DEFAULT_SETTINGS, theme: 'dark', autoQueen: true });
    });
  });

  describe('send', () => {
    it.each([
      ['without network', () => vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError()))],
      ['while the API fails', () => stubAccountApi({ '/api/me': { status: 503 } })],
    ])('keeps a change %s, over the older value of the account, then sends it', async (_, fail) => {
      fail();
      receiveAccount(ACCOUNT);
      changeSettings({ theme: 'light' });
      await vi.waitFor(() => expect(fetch).toHaveBeenCalledTimes(1));
      await sync.send();

      sync.takeAccount({ ...ACCOUNT });
      expect(readShown().theme).toBe('light');
      expect(readWaiting()).toEqual({ theme: 'light' });

      const api = stubSettingsApi(ACCOUNT);
      await vi.waitFor(async () => {
        await sync.send();
        expect(api.account.settings.theme).toBe('light');
      });
      expect(readWaiting()).toEqual({});
    });

    it.each([
      ['ended', { status: 401, body: { code: 'UNAUTHORIZED' } }],
      ['is the one of another player', { status: 409, body: { code: 'OTHER_ACCOUNT' } }],
    ])('reads the account again when the session %s', async (_, answer) => {
      stubAccountApi({ '/api/me': answer });
      const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
      receiveAccount(ACCOUNT);

      changeSettings({ theme: 'light' });

      await vi.waitFor(() =>
        expect(invalidate).toHaveBeenCalledWith({ queryKey: ACCOUNT_QUERY_KEY })
      );
      expect(readWaiting()).toEqual({ theme: 'light' });
    });

    it('does not bring back the account of a player who signed out meanwhile', async () => {
      const { answers } = holdRequests();
      receiveAccount(ACCOUNT);
      changeSettings({ theme: 'light' });
      await settle();

      signedInStore.set(false);
      syncRecordStore.forget();
      queryClient.removeQueries({ queryKey: ACCOUNT_QUERY_KEY });
      answers[0](jsonResponse({ body: ACCOUNT }));
      await settle();

      expect(queryClient.getQueryData(ACCOUNT_QUERY_KEY)).toBeUndefined();
      expect(readWaiting()).toEqual({});
      expect(readShown().theme).toBe('light');
    });

    it('keeps the account that it has when the answer is not an account', async () => {
      stubAccountApi({ '/api/me': { body: undefined } });
      receiveAccount(ACCOUNT);
      await settle();
      syncRecordStore.add({ theme: 'light' });

      await sync.send();

      expect(readWaiting()).toEqual({});
      expect(queryClient.getQueryData(ACCOUNT_QUERY_KEY)).toEqual(ACCOUNT);
    });

    it('does not hide an error of the app itself', async () => {
      stubSettingsApi(ACCOUNT);
      receiveAccount(ACCOUNT);
      await settle();
      syncRecordStore.add({ theme: 'light' });
      vi.spyOn(queryClient, 'cancelQueries').mockRejectedValue(new Error('A bug.'));

      await expect(sync.send()).rejects.toThrow('A bug.');
    });
  });

  describe('sendBeforeSignOut', () => {
    /** Leaves a change waiting, as after a request that failed. */
    const leaveChangeWaiting = async () => {
      stubAccountApi({ '/api/me': { status: 503 } });
      receiveAccount(ACCOUNT);
      changeSettings({ theme: 'light' });
      await sync.send();
      expect(readWaiting()).toEqual({ theme: 'light' });
    };

    it('gives the account the change that waits', async () => {
      await leaveChangeWaiting();
      const api = stubSettingsApi(ACCOUNT);

      await sync.sendBeforeSignOut();

      expect(api.account.settings.theme).toBe('light');
      expect(readWaiting()).toEqual({});
    });

    it('sends nothing and ends at once when nothing waits', async () => {
      vi.useFakeTimers();
      const api = stubSettingsApi(ACCOUNT);
      receiveAccount(ACCOUNT);
      await sync.send();
      const timerCount = vi.getTimerCount();

      await sync.sendBeforeSignOut();

      expect(api.fetchStub).not.toHaveBeenCalled();
      expect(vi.getTimerCount()).toBe(timerCount);
    });

    it('waits for the request on its way, then sends what is left', async () => {
      const { answers, fetchStub } = holdRequests();
      const onSent = vi.fn();
      receiveAccount(ACCOUNT);
      changeSettings({ theme: 'light' });
      await settle();
      changeSettings({ autoQueen: true });

      const sent = sync.sendBeforeSignOut().then(onSent);
      await settle();
      expect(fetchStub).toHaveBeenCalledTimes(1);

      answers[0](jsonResponse({ body: ACCOUNT }));
      await vi.waitFor(() => expect(fetchStub).toHaveBeenCalledTimes(2));
      expect(JSON.parse(fetchStub.mock.lastCall[1].body).settings).toEqual({ autoQueen: true });
      expect(onSent).not.toHaveBeenCalled();

      answers[1](jsonResponse({ body: ACCOUNT }));
      await sent;
      expect(readWaiting()).toEqual({});
    });

    it('waits for the first settings of an account that keeps none', async () => {
      const { answers } = holdRequests();
      const onSent = vi.fn();
      receiveAccount({ ...ACCOUNT, settings: {} });

      const sent = sync.sendBeforeSignOut().then(onSent);
      await settle();
      expect(onSent).not.toHaveBeenCalled();

      answers[0](jsonResponse({ body: ACCOUNT }));
      await sent;
      expect(onSent).toHaveBeenCalledTimes(1);
    });

    it('ends without an answer once the limit is reached, and keeps the change', async () => {
      vi.useFakeTimers();
      holdRequests();
      const onSent = vi.fn();
      receiveAccount(ACCOUNT);
      changeSettings({ theme: 'light' });

      sync.sendBeforeSignOut().then(onSent);
      await vi.advanceTimersByTimeAsync(SIGN_OUT_SEND_LIMIT_MS - 1);
      expect(onSent).not.toHaveBeenCalled();

      await vi.advanceTimersByTimeAsync(1);
      expect(onSent).toHaveBeenCalledTimes(1);
      expect(readWaiting()).toEqual({ theme: 'light' });
    });

    it.each([
      ['without network', () => vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError()))],
      ['refused by the API', () => stubAccountApi({ '/api/me': { status: 400 } })],
      ['of an ended session', () => stubAccountApi({ '/api/me': { status: 401 } })],
      [
        'that meets an error of the app',
        () => {
          stubSettingsApi(ACCOUNT);
          vi.spyOn(syncRecordStore, 'remove').mockImplementationOnce(() => {
            throw new Error('A bug.');
          });
        },
      ],
    ])('ends before the limit after a request %s, and keeps the change', async (_, fail) => {
      await leaveChangeWaiting();
      vi.useFakeTimers();
      fail();

      await sync.sendBeforeSignOut();

      expect(fetch).toHaveBeenCalledTimes(1);
      expect(vi.getTimerCount()).toBe(0);
      expect(readWaiting()).toEqual({ theme: 'light' });
    });
  });

  describe('with a request still on its way when the player changes', () => {
    /** The player who signs in next on this device. */
    const NEXT_ACCOUNT = Object.freeze({
      ...ACCOUNT,
      id: 'b2',
      settings: Object.freeze({ ...DEFAULT_SETTINGS, theme: 'dark' }),
    });

    /** Sends a change of the first player, whose answer waits, and gives the held requests. */
    const holdFirstChange = async () => {
      const requests = holdRequests();
      receiveAccount(ACCOUNT);
      changeSettings({ theme: 'light' });
      await settle();
      expect(requests.fetchStub).toHaveBeenCalledTimes(1);
      return requests;
    };

    /**
     * Starts to read the account of the next player, as `useAccount` does after the sign-in.
     *
     * @returns {(account: object) => void} The function that answers.
     */
    const readNextAccount = () => {
      let answer;
      queryClient.removeQueries({ queryKey: ACCOUNT_QUERY_KEY });
      const queryFn = () => new Promise((resolve) => (answer = resolve));
      queryClient.fetchQuery({ queryKey: ACCOUNT_QUERY_KEY, queryFn }).catch(() => {});
      return (account) => answer(account);
    };

    it.each([
      ['in this tab', () => sync.leaveSession()],
      ['in another tab, which this one did not hear of', () => {}],
    ])('lets the next account be read, after a sign-in %s', async (_, leave) => {
      const { answers } = await holdFirstChange();
      leave();
      syncRecordStore.forget();
      syncRecordStore.open();
      const answerNextAccount = readNextAccount();

      answers[0](jsonResponse({ body: ACCOUNT }));
      await settle();
      answerNextAccount(NEXT_ACCOUNT);
      await settle();

      expect(queryClient.getQueryData(ACCOUNT_QUERY_KEY)).toEqual(NEXT_ACCOUNT);
    });

    it('leaves the record of the next session as it is, even for the same player', async () => {
      const { answers } = await holdFirstChange();
      sync.leaveSession();
      syncRecordStore.forget();
      receiveAccount(ACCOUNT);
      syncRecordStore.add({ theme: 'light' });

      answers[0](jsonResponse({ body: ACCOUNT }));
      await settle();

      expect(readWaiting()).toEqual({ theme: 'light' });
    });

    it('does not doubt the next session after a 401 of the last one', async () => {
      const { answers } = await holdFirstChange();
      const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
      sync.leaveSession();

      answers[0](jsonResponse({ status: 401, body: { code: 'UNAUTHORIZED' } }));
      await settle();

      expect(invalidate).not.toHaveBeenCalled();
    });

    it('sends the changes of the next player without waiting for the last answer', async () => {
      const { answers, fetchStub } = await holdFirstChange();
      sync.leaveSession();
      syncRecordStore.forget();
      receiveAccount(NEXT_ACCOUNT);

      changeSettings({ autoQueen: true });
      await settle();

      expect(fetchStub).toHaveBeenCalledTimes(2);
      expect(JSON.parse(fetchStub.mock.calls[1][1].body)).toEqual({
        accountId: 'b2',
        settings: { autoQueen: true },
        initialSettings: {},
      });

      answers[0](jsonResponse({ body: ACCOUNT }));
      await settle();
      changeSettings({ showsCoordinates: false });
      await settle();
      expect(fetchStub).toHaveBeenCalledTimes(2);
      expect(readWaiting()).toEqual({ autoQueen: true, showsCoordinates: false });
    });

    it('sends nothing more of a session that was left', async () => {
      const { answers, fetchStub } = await holdFirstChange();
      changeSettings({ autoQueen: true });
      sync.leaveSession();

      answers[0](jsonResponse({ body: ACCOUNT }));
      await settle();

      expect(fetchStub).toHaveBeenCalledTimes(1);
    });
  });
});

describe('getSettingsSync', () => {
  it('gives the same functions to the whole app, others to another one', () => {
    const first = getSettingsSync({ queryClient });

    expect(getSettingsSync({ queryClient })).toBe(first);
    expect(getSettingsSync({ queryClient: createQueryClient() })).not.toBe(first);
  });
});
