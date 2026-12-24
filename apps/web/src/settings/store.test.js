import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MOTION_ATTRIBUTE } from '../design-system/motion/constants.js';
import {
  THEME_ATTRIBUTE,
  THEME_COLORS,
  THEME_STORAGE_KEY,
} from '../design-system/theme/constants.js';
import {
  addThemeColorElements,
  blockLocalStorage,
  readThemeColors,
  removeThemeColorElements,
} from '../design-system/theme/test-utils.js';
import { DEFAULT_SETTINGS, SETTINGS_STORAGE_KEY } from './constants.js';
import { storeSettings } from './storage.js';
import { createSettingsStore, initSettings, settingsStore, updateSettings } from './store.js';
import { stubDeviceMedia } from './test-utils.js';

let restoreLocalStorage = () => {};
let stops = [];

/** Reads what `<html>` shows: its theme and its level of motion. */
const readShown = () => ({
  theme: document.documentElement.getAttribute(THEME_ATTRIBUTE),
  motion: document.documentElement.getAttribute(MOTION_ATTRIBUTE),
});

/**
 * Starts a store, and stops it after the test.
 *
 * @param {ReturnType<typeof createSettingsStore>} store The store.
 */
const startStore = (store) => {
  stops.push(store.start());
};

/**
 * Sends the event of a change of `localStorage` by another tab.
 *
 * @param {string | null} key The changed key, `null` when the other tab cleared the storage.
 */
const dispatchStorageEvent = (key) => {
  window.dispatchEvent(new StorageEvent('storage', { key }));
};

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  for (const stop of stops) stop();
  stops = [];
  restoreLocalStorage();
  restoreLocalStorage = () => {};
  vi.unstubAllGlobals();
  localStorage.clear();
  document.documentElement.removeAttribute(THEME_ATTRIBUTE);
  document.documentElement.removeAttribute(MOTION_ATTRIBUTE);
  removeThemeColorElements();
});

describe('createSettingsStore', () => {
  describe('getState', () => {
    it('reads the settings of a first visit and the wishes of the device', () => {
      stubDeviceMedia({ isLight: true, reducesMotion: true });

      expect(createSettingsStore().getState()).toEqual({
        settings: DEFAULT_SETTINGS,
        device: { theme: 'light', reducesMotion: true },
      });
    });

    it('reads the kept settings', () => {
      stubDeviceMedia();
      storeSettings({ ...DEFAULT_SETTINGS, theme: 'light', autoQueen: true });

      expect(createSettingsStore().getState().settings).toEqual({
        ...DEFAULT_SETTINGS,
        theme: 'light',
        autoQueen: true,
      });
    });

    it('gives the same object until the settings change', () => {
      stubDeviceMedia();
      const store = createSettingsStore();

      expect(store.getState()).toBe(store.getState());
    });

    it('reads the storage once, on the first call', () => {
      stubDeviceMedia();
      const store = createSettingsStore();
      store.getState();
      localStorage.setItem(THEME_STORAGE_KEY, 'light');

      expect(store.getState().settings.theme).toBe('system');
    });
  });

  describe('start', () => {
    it('shows the theme of the device and every effect on a first visit', () => {
      stubDeviceMedia({ isLight: true });

      startStore(createSettingsStore());

      expect(readShown()).toEqual({ theme: 'light', motion: 'full' });
    });

    it('shows the dark theme when the device states nothing and nothing is kept', () => {
      vi.stubGlobal('matchMedia', undefined);

      startStore(createSettingsStore());

      expect(readShown()).toEqual({ theme: 'dark', motion: 'full' });
    });

    it('shows the kept theme over the device, and the kept reduced motion', () => {
      stubDeviceMedia({ isLight: true });
      storeSettings({ ...DEFAULT_SETTINGS, theme: 'dark', reducesMotion: true });

      startStore(createSettingsStore());

      expect(readShown()).toEqual({ theme: 'dark', motion: 'reduced' });
    });

    it('reduces the motion when the device asks for it', () => {
      stubDeviceMedia({ reducesMotion: true });

      startStore(createSettingsStore());

      expect(readShown().motion).toBe('reduced');
    });

    it('keeps nothing on the first visit, so that the theme goes on following the device', () => {
      stubDeviceMedia({ isLight: true });

      startStore(createSettingsStore());

      expect(localStorage.getItem(THEME_STORAGE_KEY)).toBeNull();
      expect(localStorage.getItem(SETTINGS_STORAGE_KEY)).toBeNull();
    });

    it('follows the theme of the device while the player keeps the theme of the device', () => {
      const device = stubDeviceMedia({ isLight: false });
      const store = createSettingsStore();
      const listener = vi.fn();
      store.subscribe(listener);
      startStore(store);

      device.change({ isLight: true });

      expect(readShown().theme).toBe('light');
      expect(store.getState().device.theme).toBe('light');
      expect(listener).toHaveBeenCalledOnce();
    });

    it('keeps the chosen theme when the device changes its own', () => {
      const device = stubDeviceMedia({ isLight: false });
      storeSettings({ ...DEFAULT_SETTINGS, theme: 'dark' });
      startStore(createSettingsStore());

      device.change({ isLight: true });

      expect(readShown().theme).toBe('dark');
    });

    it('gives the browser the color of the theme kept, over that of the device', () => {
      stubDeviceMedia({ isLight: false });
      addThemeColorElements();
      storeSettings({ ...DEFAULT_SETTINGS, theme: 'light' });

      startStore(createSettingsStore());

      expect(readThemeColors()).toEqual([THEME_COLORS.light, THEME_COLORS.light]);
    });

    it('changes the color of the browser with the device while the theme follows it', () => {
      const device = stubDeviceMedia({ isLight: false });
      addThemeColorElements();
      startStore(createSettingsStore());
      expect(readThemeColors()).toEqual([THEME_COLORS.dark, THEME_COLORS.dark]);

      device.change({ isLight: true });

      expect(readThemeColors()).toEqual([THEME_COLORS.light, THEME_COLORS.light]);
    });

    it('keeps the color of the chosen theme when the device changes its own', () => {
      const device = stubDeviceMedia({ isLight: true });
      addThemeColorElements();
      storeSettings({ ...DEFAULT_SETTINGS, theme: 'dark' });
      startStore(createSettingsStore());

      device.change({ isLight: false });
      device.change({ isLight: true });

      expect(readThemeColors()).toEqual([THEME_COLORS.dark, THEME_COLORS.dark]);
    });

    it('follows the device when it starts or stops asking for reduced motion', () => {
      const device = stubDeviceMedia();
      const store = createSettingsStore();
      startStore(store);

      device.change({ reducesMotion: true });
      expect(readShown().motion).toBe('reduced');
      expect(store.getState().device.reducesMotion).toBe(true);

      device.change({ reducesMotion: false });
      expect(readShown().motion).toBe('full');
    });

    it('stops following the device once stopped', () => {
      const device = stubDeviceMedia({ isLight: false });
      const stop = createSettingsStore().start();
      expect(device.countListeners()).toBe(2);

      stop();
      device.change({ isLight: true });

      expect(device.countListeners()).toBe(0);
      expect(readShown().theme).toBe('dark');
    });

    it('shows the settings without following a device whose lists have no listeners', () => {
      vi.stubGlobal('matchMedia', () => ({ matches: true }));

      startStore(createSettingsStore());

      expect(readShown()).toEqual({ theme: 'light', motion: 'reduced' });
    });

    it.each([SETTINGS_STORAGE_KEY, THEME_STORAGE_KEY, null])(
      'reads the settings again when another tab changes the key %j',
      (key) => {
        stubDeviceMedia();
        const store = createSettingsStore();
        startStore(store);
        storeSettings({ ...DEFAULT_SETTINGS, theme: 'light', showsCoordinates: false });

        dispatchStorageEvent(key);

        expect(store.getState().settings).toEqual({
          ...DEFAULT_SETTINGS,
          theme: 'light',
          showsCoordinates: false,
        });
        expect(readShown().theme).toBe('light');
      }
    );

    it('ignores the change of another key by another tab', () => {
      stubDeviceMedia();
      const store = createSettingsStore();
      startStore(store);
      const state = store.getState();
      storeSettings({ ...DEFAULT_SETTINGS, theme: 'light' });

      dispatchStorageEvent('ec-game');

      expect(store.getState()).toBe(state);
    });

    it('stops following the other tabs once stopped', () => {
      stubDeviceMedia();
      const store = createSettingsStore();
      store.start()();
      storeSettings({ ...DEFAULT_SETTINGS, theme: 'light' });

      dispatchStorageEvent(THEME_STORAGE_KEY);

      expect(store.getState().settings.theme).toBe('system');
    });
  });

  describe('update', () => {
    it('shows and keeps a change at once, and tells its listeners', () => {
      stubDeviceMedia({ isLight: false });
      const store = createSettingsStore();
      const listener = vi.fn();
      store.subscribe(listener);

      expect(store.update({ theme: 'light', reducesMotion: true })).toBe(true);

      expect(readShown()).toEqual({ theme: 'light', motion: 'reduced' });
      expect(store.getState().settings).toEqual({
        ...DEFAULT_SETTINGS,
        theme: 'light',
        reducesMotion: true,
      });
      expect(createSettingsStore().getState().settings.theme).toBe('light');
      expect(listener).toHaveBeenCalledOnce();
    });

    it('follows the device again for the theme of the device', () => {
      stubDeviceMedia({ isLight: true });
      const store = createSettingsStore();
      store.update({ theme: 'dark' });

      store.update({ theme: 'system' });

      expect(readShown().theme).toBe('light');
      expect(localStorage.getItem(THEME_STORAGE_KEY)).toBeNull();
    });

    it('switches the color of the browser with the theme chosen, then back to the device', () => {
      stubDeviceMedia({ isLight: true });
      addThemeColorElements();
      const store = createSettingsStore();

      store.update({ theme: 'dark' });
      expect(readThemeColors()).toEqual([THEME_COLORS.dark, THEME_COLORS.dark]);

      store.update({ theme: 'light' });
      expect(readThemeColors()).toEqual([THEME_COLORS.light, THEME_COLORS.light]);

      store.update({ theme: 'dark' });
      store.update({ theme: 'system' });
      expect(readThemeColors()).toEqual([THEME_COLORS.light, THEME_COLORS.light]);
    });

    it('leaves the color of the browser as it is for a change that does not fit', () => {
      stubDeviceMedia({ isLight: false });
      addThemeColorElements();
      const store = createSettingsStore();
      store.update({ theme: 'light' });

      store.update({ theme: 'sepia' });

      expect(readThemeColors()).toEqual([THEME_COLORS.light, THEME_COLORS.light]);
    });

    it('keeps the reduced motion of the device when the player turns the setting off', () => {
      stubDeviceMedia({ reducesMotion: true });
      const store = createSettingsStore();

      store.update({ reducesMotion: false });

      expect(readShown().motion).toBe('reduced');
    });

    it.each([{ theme: 'sepia' }, { autoQueen: 'yes' }, null, 'light'])(
      'changes no setting for %j',
      (changes) => {
        stubDeviceMedia();
        const store = createSettingsStore();

        store.update(changes);

        expect(store.getState().settings).toEqual(DEFAULT_SETTINGS);
      }
    );

    it('still shows a change that a blocked storage cannot keep', () => {
      stubDeviceMedia();
      restoreLocalStorage = blockLocalStorage();
      const store = createSettingsStore();

      expect(store.update({ theme: 'light' })).toBe(false);

      expect(readShown().theme).toBe('light');
      expect(store.getState().settings.theme).toBe('light');
    });

    it('stops telling a listener once it unsubscribed', () => {
      stubDeviceMedia();
      const store = createSettingsStore();
      const listener = vi.fn();
      const unsubscribe = store.subscribe(listener);

      unsubscribe();
      store.update({ autoQueen: true });

      expect(listener).not.toHaveBeenCalled();
    });
  });

  describe('subscribeToUpdates', () => {
    it('gives the changes of the player that fit, until it is unsubscribed', () => {
      stubDeviceMedia();
      const store = createSettingsStore();
      const listener = vi.fn();
      const unsubscribe = store.subscribeToUpdates(listener);

      store.update({ theme: 'light', autoQueen: 'yes', sounds: true });
      unsubscribe();
      store.update({ theme: 'dark' });

      expect(listener.mock.calls).toEqual([[{ theme: 'light' }]]);
    });

    it('stays silent for the settings of the account and those of another tab', () => {
      stubDeviceMedia();
      const store = createSettingsStore();
      const listener = vi.fn();
      store.subscribeToUpdates(listener);

      store.adopt({ theme: 'light' });
      storeSettings({ ...DEFAULT_SETTINGS, autoQueen: true });
      store.reload();

      expect(listener).not.toHaveBeenCalled();
    });
  });

  describe('adopt', () => {
    it('shows and keeps the settings that fit, and leaves the others as they are', () => {
      stubDeviceMedia();
      storeSettings({ ...DEFAULT_SETTINGS, autoQueen: true });
      const store = createSettingsStore();
      const listener = vi.fn();
      store.subscribe(listener);

      store.adopt({ theme: 'light', showsCoordinates: 'no' });

      const expected = { ...DEFAULT_SETTINGS, theme: 'light', autoQueen: true };
      expect(store.getState().settings).toEqual(expected);
      expect(createSettingsStore().getState().settings).toEqual(expected);
      expect(readShown().theme).toBe('light');
      expect(listener).toHaveBeenCalledTimes(1);
    });

    it.each([undefined, null, {}, 'light', { theme: 'system' }])(
      'changes and keeps nothing for %j, which the device already shows',
      (settings) => {
        stubDeviceMedia();
        const store = createSettingsStore();
        const listener = vi.fn();
        store.subscribe(listener);

        store.adopt(settings);

        expect(listener).not.toHaveBeenCalled();
        expect(localStorage).toHaveLength(0);
      }
    );
  });

  describe('reload', () => {
    it('reads the settings and the device again', () => {
      const device = stubDeviceMedia();
      const store = createSettingsStore();
      store.getState();
      storeSettings({ ...DEFAULT_SETTINGS, showsLegalMoves: false });
      device.change({ isLight: true });

      store.reload();

      expect(store.getState()).toEqual({
        settings: { ...DEFAULT_SETTINGS, showsLegalMoves: false },
        device: { theme: 'light', reducesMotion: false },
      });
      expect(readShown().theme).toBe('light');
    });
  });
});

describe('the store of the app', () => {
  afterEach(() => {
    settingsStore.reload();
  });

  it('is started by initSettings, which shows the settings', () => {
    stubDeviceMedia({ isLight: true });
    settingsStore.reload();

    stops.push(initSettings());

    expect(readShown()).toEqual({ theme: 'light', motion: 'full' });
  });

  it('is changed by updateSettings', () => {
    stubDeviceMedia();

    expect(updateSettings({ autoQueen: true })).toBe(true);

    expect(settingsStore.getState().settings.autoQueen).toBe(true);
  });
});
