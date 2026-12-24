import { REDUCED_MOTION_QUERY } from '../design-system/motion/constants.js';
import { applyMotion } from '../design-system/motion/utils.js';
import { LIGHT_SCHEME_QUERY } from '../design-system/theme/constants.js';
import { applyTheme } from '../design-system/theme/utils.js';
import { WATCHED_STORAGE_KEYS } from './constants.js';
import { readStoredSettings, storeSettings } from './storage.js';
import {
  getReducesMotion,
  getShownTheme,
  mergeSettings,
  pickSettings,
  readDevicePreferences,
} from './utils.js';

/** The event of a media query list whose match changes. */
const MEDIA_CHANGE_EVENT = 'change';

/** The event of a window whose `localStorage` another tab of the site changed. */
const STORAGE_EVENT = 'storage';

/** The media queries whose change changes what the page shows: the theme and the motion. */
const DEVICE_QUERIES = Object.freeze([LIGHT_SCHEME_QUERY, REDUCED_MOTION_QUERY]);

/**
 * @typedef {object} SettingsStore
 * @property {() => Readonly<import('./types.js').SettingsState>} getState The settings and the
 *   wishes of the device, read from the storage on the first call. The same object until they
 *   change, as `useSyncExternalStore` needs.
 * @property {(listener: () => void) => () => void} subscribe Calls a listener after each change,
 *   until the function it returns is called.
 * @property {(changes: unknown) => boolean} update Shows the settings that the player changed at
 *   once and keeps them; tells whether the storage kept them. A change that does not fit its
 *   setting is left out.
 * @property {(settings: unknown) => void} adopt Shows and keeps settings that the player did not
 *   change here, those of the account. One that does not fit is left out.
 * @property {(listener: (changes: Partial<import('./types.js').Settings>) => void) => () => void}
 *   subscribeToUpdates Gives a listener the changes of each `update` of this tab, until the
 *   function it returns is called: those of the player, which the account keeps too.
 * @property {() => void} reload Reads the settings from the storage again, as another tab may have
 *   changed them.
 * @property {() => () => void} start Shows the settings on `<html>`, then follows the device and
 *   the other tabs until the function it returns is called.
 */

/**
 * Reads the settings that the storage keeps and the wishes of the device.
 *
 * @returns {Readonly<import('./types.js').SettingsState>} The state.
 */
function readState() {
  return Object.freeze({ settings: readStoredSettings(), device: readDevicePreferences() });
}

/**
 * Shows the settings on `<html>`: the theme in `data-theme`, the level of motion in `data-motion`.
 *
 * @param {Readonly<import('./types.js').SettingsState>} state The state.
 */
function applyState(state) {
  applyTheme(getShownTheme(state));
  applyMotion(getReducesMotion(state));
}

/**
 * Listens to the changes of a media query, in a browser whose `matchMedia` lists support it.
 *
 * @param {object} params
 * @param {string} params.query The media query.
 * @param {() => void} params.listener Called after each change.
 * @returns {() => void} The function that stops listening.
 */
function listenToMediaQuery({ query, listener }) {
  const list = typeof window.matchMedia === 'function' ? window.matchMedia(query) : null;
  if (typeof list?.addEventListener !== 'function') return () => {};
  list.addEventListener(MEDIA_CHANGE_EVENT, listener);
  return () => list.removeEventListener(MEDIA_CHANGE_EVENT, listener);
}

/**
 * Creates the store of the settings: the one place that reads, checks, shows and keeps them, so
 * that the header, the settings screen and the game read the same values. It knows nothing of the
 * account, whose `account/settings-sync/` listens to the changes of the player.
 *
 * @returns {SettingsStore} The store.
 */
export function createSettingsStore() {
  /** @type {Readonly<import('./types.js').SettingsState> | null} */
  let state = null;
  const listeners = new Set();
  const updateListeners = new Set();

  const getState = () => {
    state ??= readState();
    return state;
  };

  /** @param {Readonly<import('./types.js').SettingsState>} nextState */
  const setState = (nextState) => {
    state = nextState;
    applyState(nextState);
    for (const listener of listeners) listener();
  };

  const subscribe = (listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  };

  const subscribeToUpdates = (listener) => {
    updateListeners.add(listener);
    return () => updateListeners.delete(listener);
  };

  /**
   * Shows settings and keeps them.
   *
   * @param {unknown} changes The settings that change.
   * @returns {boolean} Whether the storage kept them.
   */
  const apply = (changes) => {
    const current = getState();
    const settings = mergeSettings({ settings: current.settings, changes });
    const isStored = storeSettings(settings);
    setState(Object.freeze({ ...current, settings }));
    return isStored;
  };

  const update = (changes) => {
    const isStored = apply(changes);
    const updates = pickSettings(changes);
    for (const listener of updateListeners) listener(updates);
    return isStored;
  };

  const adopt = (settings) => {
    const current = getState().settings;
    const hasChange = Object.entries(pickSettings(settings)).some(
      ([key, value]) => current[key] !== value
    );
    if (hasChange) apply(settings);
  };

  const reload = () => setState(readState());

  const followDevice = () =>
    setState(Object.freeze({ ...getState(), device: readDevicePreferences() }));

  /** @param {StorageEvent} event */
  const followOtherTab = (event) => {
    const isClear = event.key === null;
    if (isClear || WATCHED_STORAGE_KEYS.includes(event.key)) reload();
  };

  const start = () => {
    applyState(getState());
    const stops = DEVICE_QUERIES.map((query) =>
      listenToMediaQuery({ query, listener: followDevice })
    );
    window.addEventListener(STORAGE_EVENT, followOtherTab);
    return () => {
      for (const stop of stops) stop();
      window.removeEventListener(STORAGE_EVENT, followOtherTab);
    };
  };

  return { getState, subscribe, update, adopt, subscribeToUpdates, reload, start };
}

/** The store of the settings of the app, which every screen shares. */
export const settingsStore = createSettingsStore();

/**
 * Shows the settings of the visitor when the page loads, then follows the device and the other
 * tabs. The page calls it once, before it renders.
 *
 * @returns {() => void} The function that stops following them.
 */
export function initSettings() {
  return settingsStore.start();
}

/**
 * Shows the settings that the player changed at once and keeps them for the next visits, and in the
 * account while signed in.
 *
 * @param {unknown} changes The changes, such as `{ theme: 'light' }`; a change that does not fit
 *   its setting is left out.
 * @returns {boolean} Whether the storage kept the settings; a storage that keeps nothing still
 *   lets them show until the page is left.
 */
export function updateSettings(changes) {
  return settingsStore.update(changes);
}
