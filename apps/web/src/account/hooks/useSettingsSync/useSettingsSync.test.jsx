import { focusManager, onlineManager } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_SETTINGS } from '../../../settings/constants.js';
import { settingsStore, updateSettings } from '../../../settings/store.js';
import { SIGNED_IN_STORAGE_KEY } from '../../constants.js';
import { syncRecordStore } from '../../settings-sync/store.js';
import {
  createAccountWrapper,
  markSignedIn,
  resetAccountState,
  stubSettingsApi,
} from '../../test-utils.js';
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

/** Opens the app, with the session that the header and the sign-in screen start and end. */
const openApp = () =>
  renderHook(
    () => {
      useSettingsSync();
      return useAccountSession();
    },
    { wrapper: createAccountWrapper() }
  );

beforeEach(() => {
  settingsStore.reload();
});

afterEach(() => {
  resetAccountState();
  settingsStore.reload();
  onlineManager.setOnline(true);
  focusManager.setFocused(undefined);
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
    ['the network', () => onlineManager.setOnline(false), () => onlineManager.setOnline(true)],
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
    /** Reads the account again, as when the player comes back to the page. */
    const readAccountAgain = () =>
      act(async () => {
        focusManager.setFocused(false);
        focusManager.setFocused(true);
      });

    /**
     * Signs in while the API gives no account, then changes the theme.
     *
     * @param {string} lastAccountId The id of the account of the last player.
     */
    const changeThemeBeforeAccount = async (lastAccountId) => {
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
      await waitFor(() => expect(api.account.settings).toEqual(expected));
      expect(readShown()).toEqual(expected);
      expect(syncRecordStore.read()).toEqual({ accountId: 'a1', changes: {} });
    });

    it('does not give that change to the last player, who signs in again', async () => {
      const { api, session } = await changeThemeBeforeAccount('a1');
      api.failure = { status: 401, body: { code: 'UNAUTHORIZED' } };
      await readAccountAgain();
      await waitFor(() => expect(localStorage.getItem('ec-signed-in')).toBeNull());

      api.failure = null;
      act(() => session.startSession());

      const expected = { ...ACCOUNT.settings, autoQueen: true };
      await waitFor(() => expect(api.account.settings).toEqual(expected));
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
