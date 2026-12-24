import { focusManager, onlineManager } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_SETTINGS } from '../../../settings/constants.js';
import { settingsStore, updateSettings } from '../../../settings/store.js';
import {
  ACCOUNT_METHODS,
  ACCOUNT_RETRY_DELAYS_MS,
  SIGNED_IN_STORAGE_KEY,
} from '../../constants.js';
import { syncRecordStore } from '../../settings-sync/store.js';
import {
  createAccountWrapper,
  markSignedIn,
  resetAccountState,
  stubSettingsApi,
} from '../../test-utils.js';
import { useAccount } from '../useAccount/useAccount.js';
import { useAccountSession } from '../useAccountSession/useAccountSession.js';
import { useSettingsSync } from './useSettingsSync.js';

/** An account that keeps the light theme, and every other setting of a first visit. */
const ACCOUNT = Object.freeze({
  id: 'a1',
  email: 'adam@exemple.fr',
  pseudo: 'Issoufi',
  settings: Object.freeze({ ...DEFAULT_SETTINGS, theme: 'light' }),
});

/** The answer of an API that fails. */
const FAILURE = Object.freeze({ status: 503, body: { code: 'ACCOUNTS_UNAVAILABLE' } });

/** Reads the settings that the device shows. */
const readShown = () => settingsStore.getState().settings;

/**
 * Opens the app, with the status of the player that the header shows, and the session that the
 * header and the sign-in screen start and end.
 */
const openApp = () =>
  renderHook(
    () => {
      useSettingsSync();
      const { status } = useAccount();
      return { status, ...useAccountSession() };
    },
    { wrapper: createAccountWrapper() }
  );

/**
 * Takes the network of the device away or gives it back, as a browser does: `navigator.onLine`
 * turns, then the window hears of it.
 *
 * @param {boolean} isOnline Whether the device has a network.
 */
const setNetwork = (isOnline) => {
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(isOnline);
  window.dispatchEvent(new Event(isOnline ? 'online' : 'offline'));
};

const loseNetwork = () => setNetwork(false);

const bringNetworkBack = () => setNetwork(true);

/** Longer than the app goes on asking for the account by itself. */
const LONG_WAIT_MS = 60_000;

/**
 * Leaves the page open while the fake clock runs.
 *
 * @param {number} durationMs How long, in milliseconds.
 */
const stayOpen = (durationMs) => act(() => vi.advanceTimersByTimeAsync(durationMs));

/** Shows the page again, after another tab. */
const comeBackToPage = () => {
  focusManager.setFocused(false);
  focusManager.setFocused(true);
};

beforeEach(() => {
  settingsStore.reload();
});

afterEach(() => {
  resetAccountState();
  settingsStore.reload();
  onlineManager.setOnline(true);
  focusManager.setFocused(undefined);
  vi.restoreAllMocks();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('useSettingsSync', () => {
  it('leaves the settings of a visitor on the device', async () => {
    const api = stubSettingsApi(ACCOUNT);
    openApp();

    await act(async () => updateSettings({ autoQueen: true }));

    expect(readShown()).toEqual({ ...DEFAULT_SETTINGS, autoQueen: true });
    expect(api.fetchStub).not.toHaveBeenCalled();
    expect(localStorage.getItem('ec-settings-sync')).toBeNull();
  });

  it('shows the settings of the account at the opening', async () => {
    stubSettingsApi(ACCOUNT);
    markSignedIn();

    openApp();

    await waitFor(() => expect(readShown()).toEqual(ACCOUNT.settings));
  });

  it('replaces the settings of the device at the sign-in, then sends each change', async () => {
    const api = stubSettingsApi(ACCOUNT);
    updateSettings({ theme: 'dark', autoQueen: true });
    const { result } = openApp();

    act(() => result.current.startSession());
    await waitFor(() => expect(readShown()).toEqual(ACCOUNT.settings));
    act(() => updateSettings({ showsCoordinates: false }));

    await waitFor(() => expect(api.account.settings.showsCoordinates).toBe(false));
    expect(api.readChanges()).toEqual([
      { accountId: 'a1', settings: { showsCoordinates: false }, initialSettings: {} },
    ]);
  });

  it('gives the settings of the device to an account that keeps none', async () => {
    const api = stubSettingsApi({ ...ACCOUNT, settings: {} });
    updateSettings({ theme: 'dark', autoQueen: true });
    markSignedIn();

    openApp();

    const expected = { ...DEFAULT_SETTINGS, theme: 'dark', autoQueen: true };
    await waitFor(() => expect(api.account.settings).toEqual(expected));
    expect(readShown()).toEqual(expected);
  });

  it('keeps the settings shown after a sign-out, and sends the account nothing more', async () => {
    const api = stubSettingsApi(ACCOUNT);
    markSignedIn();
    const { result } = openApp();
    await waitFor(() => expect(readShown().theme).toBe('light'));

    act(() => result.current.endSession());
    expect(readShown()).toEqual(ACCOUNT.settings);
    await act(async () => updateSettings({ autoQueen: true }));

    expect(readShown().autoQueen).toBe(true);
    expect(api.readChanges()).toEqual([]);
    expect(localStorage.getItem('ec-settings-sync')).toBeNull();

    act(() => result.current.startSession());
    await waitFor(() => expect(readShown()).toEqual(ACCOUNT.settings));
    expect(api.readChanges()).toEqual([]);
  });

  it.each([
    ['the network', loseNetwork, bringNetworkBack],
    ['the player', () => focusManager.setFocused(false), () => focusManager.setFocused(true)],
  ])('sends the changes that wait when %s comes back', async (_, leave, comeBack) => {
    const api = stubSettingsApi(ACCOUNT);
    markSignedIn();
    openApp();
    await waitFor(() => expect(readShown().theme).toBe('light'));
    act(leave);
    api.failure = FAILURE;
    await act(async () => updateSettings({ theme: 'dark' }));
    await waitFor(() => expect(api.readChanges()).toHaveLength(1));
    expect(api.account.settings.theme).toBe('light');

    api.failure = null;
    act(comeBack);

    await waitFor(() => expect(api.account.settings.theme).toBe('dark'));
    expect(readShown().theme).toBe('dark');
  });

  it.each([
    ['the network', loseNetwork, bringNetworkBack],
    ['the player', () => focusManager.setFocused(false), () => focusManager.setFocused(true)],
  ])(
    'sends them when %s comes back, even if the reading fails then',
    async (_, leave, comeBack) => {
      const api = stubSettingsApi(ACCOUNT);
      markSignedIn();
      openApp();
      await waitFor(() => expect(readShown().theme).toBe('light'));
      act(leave);
      api.failure = FAILURE;
      await act(async () => updateSettings({ theme: 'dark' }));
      await waitFor(() => expect(api.readChanges()).toHaveLength(1));

      api.failure = null;
      const answer = api.fetchStub.getMockImplementation();
      api.fetchStub.mockImplementation(async (path, init) => {
        const isReading = init.method === ACCOUNT_METHODS.read;
        return isReading ? Response.json({}, { status: 500 }) : answer(path, init);
      });
      act(comeBack);

      await waitFor(() => expect(api.account.settings.theme).toBe('dark'));
    }
  );

  it('keeps the changes of a session that expired for the next sign-in', async () => {
    const api = stubSettingsApi(ACCOUNT);
    markSignedIn();
    const { result } = openApp();
    await waitFor(() => expect(readShown().theme).toBe('light'));

    api.failure = { status: 401, body: { code: 'UNAUTHORIZED' } };
    act(() => updateSettings({ theme: 'dark' }));
    await waitFor(() => expect(localStorage.getItem('ec-signed-in')).toBeNull());
    expect(syncRecordStore.read()).toEqual({ accountId: 'a1', changes: { theme: 'dark' } });

    api.failure = null;
    act(() => result.current.startSession());
    await waitFor(() => expect(api.account.settings.theme).toBe('dark'));
    expect(readShown().theme).toBe('dark');
  });

  it('sends a change again at a new sign-in over the session where it got no answer', async () => {
    const api = stubSettingsApi(ACCOUNT);
    markSignedIn();
    const { result } = openApp();
    await waitFor(() => expect(readShown().theme).toBe('light'));
    api.fetchStub.mockImplementationOnce(() => new Promise(() => {}));
    await act(async () => updateSettings({ theme: 'dark' }));
    expect(api.readChanges()).toHaveLength(1);

    act(() => result.current.startSession());

    await waitFor(() => expect(api.account.settings.theme).toBe('dark'));
    expect(api.readChanges()).toHaveLength(2);
  });

  describe('when the app cannot read the account', () => {
    /** The error that `fetch` throws when nothing answers. */
    const NO_ANSWER = Object.freeze(new TypeError('Failed to fetch'));

    /** The answer of a server that fails. */
    const SERVER_ERROR = Object.freeze({ status: 500, body: undefined });

    /** How many requests a series holds: the reading, and one after each delay. */
    const SERIES_LENGTH = ACCOUNT_RETRY_DELAYS_MS.length + 1;

    /** Changes a setting, then leaves the page open. */
    const changeAndWait = async (changes) => {
      await act(async () => updateSettings(changes));
      await stayOpen(LONG_WAIT_MS);
    };

    /** Opens the app with a session, on a device that follows the account. */
    const openSignedIn = () => {
      vi.useFakeTimers();
      const api = stubSettingsApi(ACCOUNT);
      syncRecordStore.follow(ACCOUNT.id);
      markSignedIn();
      return { api, open: openApp };
    };

    /** Opens the app on a device without network, and leaves the page open. */
    const openOffline = async () => {
      const { api, open } = openSignedIn();
      loseNetwork();
      const { result, unmount } = open();
      await stayOpen(LONG_WAIT_MS);
      return { api, result, unmount };
    };

    /**
     * Opens the app while the API fails, until the app no longer asks by itself.
     *
     * @param {object} [failure] What the API gives in place of the account; a 500 by default.
     */
    const openWithFailure = async (failure = SERVER_ERROR) => {
      const { api, open } = openSignedIn();
      api.failure = failure;
      const { result, unmount } = open();
      await stayOpen(LONG_WAIT_MS);
      return { api, result, unmount };
    };

    it('asks for nothing without network, then sends what waits once it is back', async () => {
      const { api, result } = await openOffline();
      await changeAndWait({ autoQueen: true });
      act(comeBackToPage);
      await changeAndWait({ showsCoordinates: false });
      expect(api.countReadings()).toBe(0);
      expect(api.readChanges()).toEqual([]);
      expect(result.current.status).toBe('pending');

      act(bringNetworkBack);
      await stayOpen(0);

      const expected = { ...ACCOUNT.settings, autoQueen: true, showsCoordinates: false };
      expect(result.current.status).toBe('signedIn');
      expect(readShown()).toEqual(expected);
      expect(api.account.settings).toEqual(expected);
      expect(api.countReadings()).toBe(1);
      expect(api.readChanges()).toEqual([
        {
          accountId: 'a1',
          settings: { autoQueen: true, showsCoordinates: false },
          initialSettings: {},
        },
      ]);
      expect(syncRecordStore.read()).toEqual({ accountId: 'a1', changes: {} });
    });

    it('reads it at the next attempt when the server fails once', async () => {
      const { api, open } = openSignedIn();
      api.failure = SERVER_ERROR;
      const { result } = open();
      await stayOpen(0);
      expect(api.countReadings()).toBe(1);
      expect(result.current.status).toBe('pending');

      api.failure = null;
      await stayOpen(LONG_WAIT_MS);

      expect(result.current.status).toBe('signedIn');
      expect(readShown()).toEqual(ACCOUNT.settings);
      expect(api.countReadings()).toBe(2);
    });

    it('asks again after 1, 2, 4, 8 then 16 seconds, and no more', async () => {
      const { api, open } = openSignedIn();
      api.failure = SERVER_ERROR;
      const { result } = open();
      await stayOpen(0);
      expect(api.countReadings()).toBe(1);

      for (const [index, delayMs] of [1000, 2000, 4000, 8000, 16_000].entries()) {
        await stayOpen(delayMs - 1);
        expect(api.countReadings()).toBe(index + 1);
        await stayOpen(1);
        expect(api.countReadings()).toBe(index + 2);
      }
      await stayOpen(LONG_WAIT_MS);

      expect(api.countReadings()).toBe(6);
      expect(result.current.status).toBe('pending');
    });

    it.each([
      ['the network comes back', 'the server failed', SERVER_ERROR, () => bringNetworkBack()],
      ['the page comes back', 'the server failed', SERVER_ERROR, () => comeBackToPage()],
      ['the network comes back', 'nothing answered', NO_ANSWER, () => bringNetworkBack()],
      ['the page comes back', 'nothing answered', NO_ANSWER, () => comeBackToPage()],
    ])('starts a new series once %s, when %s', async (_, __, failure, comeBack) => {
      const { api, result } = await openWithFailure(failure);
      expect(api.countReadings()).toBe(SERIES_LENGTH);
      act(comeBack);
      await stayOpen(LONG_WAIT_MS);
      expect(api.countReadings()).toBe(2 * SERIES_LENGTH);
      await changeAndWait({ autoQueen: true });
      expect(api.countReadings()).toBe(3 * SERIES_LENGTH);

      api.failure = null;
      act(comeBack);
      await stayOpen(0);

      const expected = { ...ACCOUNT.settings, autoQueen: true };
      expect(result.current.status).toBe('signedIn');
      expect(readShown()).toEqual(expected);
      expect(api.account.settings).toEqual(expected);
      expect(api.countReadings()).toBe(3 * SERIES_LENGTH + 1);
    });

    it('reads it at the next change after six failures, and sends that change', async () => {
      const { api, result } = await openWithFailure();
      await stayOpen(LONG_WAIT_MS);
      expect(api.countReadings()).toBe(6);

      api.failure = null;
      act(() => updateSettings({ showsCoordinates: false }));
      await stayOpen(0);

      const expected = { ...ACCOUNT.settings, showsCoordinates: false };
      expect(result.current.status).toBe('signedIn');
      expect(readShown()).toEqual(expected);
      expect(api.account.settings).toEqual(expected);
    });

    it('does not wait for the next attempt when the network comes back before it', async () => {
      const { api, open } = openSignedIn();
      api.failure = NO_ANSWER;
      const { result } = open();
      await stayOpen(1000 + 2000 + 1500);
      expect(api.countReadings()).toBe(3);

      api.failure = null;
      act(bringNetworkBack);
      await stayOpen(0);

      expect(result.current.status).toBe('signedIn');
      expect(api.countReadings()).toBe(4);
    });

    it.each([
      ['the device is offline', () => loseNetwork(), () => bringNetworkBack()],
      ['the page is hidden', () => focusManager.setFocused(false), () => comeBackToPage()],
    ])('makes no attempt while %s', async (_, leave, comeBack) => {
      const { api, open } = openSignedIn();
      api.failure = SERVER_ERROR;
      open();
      await stayOpen(0);
      act(leave);
      await stayOpen(LONG_WAIT_MS);
      expect(api.countReadings()).toBe(1);

      act(comeBack);
      await stayOpen(LONG_WAIT_MS);
      expect(api.countReadings()).toBe(1 + SERIES_LENGTH);
    });

    it('waits to be shown when the page opens hidden', async () => {
      const { api, open } = openSignedIn();
      focusManager.setFocused(false);
      const { result } = open();
      await stayOpen(LONG_WAIT_MS);
      expect(api.countReadings()).toBe(0);

      act(comeBackToPage);
      await stayOpen(0);

      expect(result.current.status).toBe('signedIn');
      expect(api.countReadings()).toBe(1);
    });

    it('asks once at a time, whatever happens meanwhile', async () => {
      const { api, result } = await openWithFailure();
      const readings = api.countReadings();
      let answer;
      api.fetchStub.mockImplementationOnce(() => new Promise((resolve) => (answer = resolve)));

      act(bringNetworkBack);
      act(() => updateSettings({ theme: 'dark' }));
      act(comeBackToPage);
      act(() => updateSettings({ autoQueen: true }));
      act(bringNetworkBack);
      await stayOpen(LONG_WAIT_MS);
      expect(api.countReadings()).toBe(readings + 1);

      api.failure = null;
      await act(async () => answer(Response.json(ACCOUNT)));
      await stayOpen(0);
      expect(result.current.status).toBe('signedIn');
      expect(api.countReadings()).toBe(readings + 1);
      expect(api.account.settings).toMatchObject({ theme: 'dark', autoQueen: true });
    });

    it('does not ask at each of many changes in a row', async () => {
      const { api } = await openWithFailure();
      const readings = api.countReadings();

      for (const theme of ['dark', 'light', 'dark', 'system']) {
        await act(async () => updateSettings({ theme }));
      }
      expect(api.countReadings()).toBe(readings + 1);
      await stayOpen(LONG_WAIT_MS);

      // The changes that followed the first request give it one whole series, not one each.
      expect(api.countReadings()).toBe(readings + 1 + SERIES_LENGTH);
    });

    it('shows a visitor when the session expired meanwhile, and keeps what waits', async () => {
      const { api, result } = await openOffline();
      await changeAndWait({ theme: 'dark' });

      api.failure = { status: 401, body: { code: 'UNAUTHORIZED' } };
      act(bringNetworkBack);
      await stayOpen(LONG_WAIT_MS);

      expect(result.current.status).toBe('visitor');
      expect(localStorage.getItem(SIGNED_IN_STORAGE_KEY)).toBeNull();
      expect(readShown().theme).toBe('dark');
      expect(api.readChanges()).toEqual([]);
      expect(syncRecordStore.read()).toEqual({ accountId: 'a1', changes: { theme: 'dark' } });
      // The API is asked twice before the app believes that the session is over.
      expect(api.countReadings()).toBe(2);
      act(comeBackToPage);
      await changeAndWait({ autoQueen: true });
      expect(api.countReadings()).toBe(2);

      api.failure = null;
      act(() => result.current.startSession());
      await stayOpen(0);
      expect(api.account.settings).toEqual({ ...ACCOUNT.settings, theme: 'dark' });
    });

    it.each([
      ['without network', () => openOffline()],
      ['while the server fails', () => openWithFailure()],
    ])('gives another account nothing of a page opened %s', async (_, open) => {
      const { api, result } = await open();
      await changeAndWait({ theme: 'dark', autoQueen: true });

      api.account = { ...ACCOUNT, id: 'b2', pseudo: 'Lea' };
      api.failure = null;
      act(bringNetworkBack);
      await stayOpen(LONG_WAIT_MS);

      expect(result.current.status).toBe('signedIn');
      expect(readShown()).toEqual(ACCOUNT.settings);
      expect(api.readChanges()).toEqual([]);
      expect(syncRecordStore.read()).toEqual({ accountId: 'b2', changes: {} });
    });

    it.each([
      ['without network', () => loseNetwork(), 0],
      ['while the server fails', () => {}, 1],
    ])('asks for nothing more once another tab signed out, %s', async (_, prepare, readings) => {
      const { api, open } = openSignedIn();
      api.failure = SERVER_ERROR;
      prepare();
      const { result } = open();
      await stayOpen(0);

      await act(async () => {
        syncRecordStore.forget();
        localStorage.removeItem(SIGNED_IN_STORAGE_KEY);
        window.dispatchEvent(new StorageEvent('storage', { key: SIGNED_IN_STORAGE_KEY }));
      });
      act(bringNetworkBack);
      act(comeBackToPage);
      await changeAndWait({ theme: 'dark' });

      expect(result.current.status).toBe('visitor');
      expect(api.countReadings()).toBe(readings);
      expect(syncRecordStore.read()).toEqual({ accountId: null, changes: {} });
    });

    it('asks for nothing for a visitor', async () => {
      vi.useFakeTimers();
      const api = stubSettingsApi(ACCOUNT);
      openApp();

      act(bringNetworkBack);
      act(comeBackToPage);
      await changeAndWait({ theme: 'dark' });

      expect(api.fetchStub).not.toHaveBeenCalled();
    });

    it('does not repeat the reading of an account that it knows', async () => {
      const { api, open } = openSignedIn();
      const { result } = open();
      await stayOpen(0);
      expect(result.current.status).toBe('signedIn');

      api.failure = SERVER_ERROR;
      act(comeBackToPage);
      await stayOpen(LONG_WAIT_MS);

      expect(api.countReadings()).toBe(2);
      expect(result.current.status).toBe('signedIn');
    });

    it.each([
      ['without network', () => openOffline(), 0],
      ['while the server fails', () => openWithFailure(), SERIES_LENGTH],
    ])('stops asking once unmounted, after an opening %s', async (_, open, readings) => {
      const { api, unmount } = await open();

      unmount();
      act(bringNetworkBack);
      act(comeBackToPage);
      await changeAndWait({ theme: 'dark' });

      expect(api.countReadings()).toBe(readings);
    });
  });

  describe('with another tab of the site', () => {
    /**
     * Changes the session as another tab does, whose writes this tab hears of afterwards.
     *
     * @param {() => void} write Writes in the storage.
     */
    const changeInOtherTab = (write) =>
      act(async () => {
        write();
        window.dispatchEvent(new StorageEvent('storage', { key: SIGNED_IN_STORAGE_KEY }));
      });

    it('leaves the record of the device to the tab where the session ended', async () => {
      stubSettingsApi(ACCOUNT);
      markSignedIn();
      openApp();
      await waitFor(() => expect(readShown().theme).toBe('light'));
      const record = localStorage.getItem('ec-settings-sync');
      expect(record).toContain('a1');

      await changeInOtherTab(() => localStorage.removeItem(SIGNED_IN_STORAGE_KEY));

      expect(localStorage.getItem('ec-settings-sync')).toBe(record);
    });

    it('ignores the answer to a change once the other tab signed out', async () => {
      const api = stubSettingsApi(ACCOUNT);
      markSignedIn();
      openApp();
      await waitFor(() => expect(readShown().theme).toBe('light'));
      let answer;
      api.fetchStub.mockImplementationOnce(() => new Promise((resolve) => (answer = resolve)));
      await act(async () => updateSettings({ theme: 'dark' }));

      await changeInOtherTab(() => {
        syncRecordStore.forget();
        localStorage.removeItem(SIGNED_IN_STORAGE_KEY);
      });
      await changeInOtherTab(() => {
        syncRecordStore.follow('a1');
        syncRecordStore.add({ theme: 'dark' });
        localStorage.setItem(SIGNED_IN_STORAGE_KEY, 'true');
        api.failure = FAILURE;
      });
      await act(async () => answer(Response.json(ACCOUNT)));

      expect(syncRecordStore.read()).toEqual({ accountId: 'a1', changes: { theme: 'dark' } });
    });
  });

  describe('when the last player left a change that waits', () => {
    /** Has the account read again, as when the network comes back. */
    const readAccountAgain = async () => {
      act(bringNetworkBack);
      await stayOpen(LONG_WAIT_MS);
    };

    /**
     * Signs in while the API gives no account, then changes the theme.
     *
     * @param {string} lastAccountId The id of the account of the last player.
     */
    const changeThemeBeforeAccount = async (lastAccountId) => {
      vi.useFakeTimers();
      syncRecordStore.follow(lastAccountId);
      syncRecordStore.add({ autoQueen: true });
      const api = stubSettingsApi(ACCOUNT);
      api.failure = FAILURE;
      const { result } = openApp();
      act(() => result.current.startSession());
      await act(async () => updateSettings({ theme: 'dark' }));
      return { api, session: result.current };
    };

    it('gives a change made before the account is known to the player who signed in', async () => {
      const { api } = await changeThemeBeforeAccount('z9');

      api.failure = null;
      await readAccountAgain();

      const expected = { ...ACCOUNT.settings, theme: 'dark' };
      expect(api.account.settings).toEqual(expected);
      expect(readShown()).toEqual(expected);
      expect(syncRecordStore.read()).toEqual({ accountId: 'a1', changes: {} });
    });

    it('does not give that change to the last player, who signs in again', async () => {
      const { api, session } = await changeThemeBeforeAccount('a1');
      api.failure = { status: 401, body: { code: 'UNAUTHORIZED' } };
      await readAccountAgain();
      expect(localStorage.getItem('ec-signed-in')).toBeNull();

      api.failure = null;
      act(() => session.startSession());
      await stayOpen(0);

      const expected = { ...ACCOUNT.settings, autoQueen: true };
      expect(api.account.settings).toEqual(expected);
      expect(readShown()).toEqual(expected);
    });
  });

  it('stops listening once unmounted', async () => {
    const api = stubSettingsApi(ACCOUNT);
    markSignedIn();
    const { unmount } = openApp();
    await waitFor(() => expect(readShown().theme).toBe('light'));

    unmount();
    await act(async () => updateSettings({ theme: 'dark' }));

    expect(api.readChanges()).toEqual([]);
  });
});
