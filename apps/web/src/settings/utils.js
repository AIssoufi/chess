import { readDeviceReducesMotion } from '../design-system/motion/utils.js';
import { readDeviceTheme } from '../design-system/theme/utils.js';
import {
  DEFAULT_SETTINGS,
  SETTINGS_VERSION,
  SWITCH_SETTING_KEYS,
  THEME_PREFERENCES,
} from './constants.js';

/** The values of `THEME_PREFERENCES`, which `isThemePreference` accepts. */
const THEME_PREFERENCE_VALUES = Object.freeze(Object.values(THEME_PREFERENCES));

/** The keys of the settings, in the order of `DEFAULT_SETTINGS`. */
const SETTING_KEYS = Object.freeze(Object.keys(DEFAULT_SETTINGS));

/**
 * Tells whether a value is a theme that a player may choose, written exactly as
 * `THEME_PREFERENCES` writes it.
 *
 * @param {unknown} value Any value, such as one read from `localStorage`.
 * @returns {value is import('./types.js').ThemePreference} Whether it is `'dark'`, `'light'` or
 *   `'system'`.
 */
export function isThemePreference(value) {
  return THEME_PREFERENCE_VALUES.includes(value);
}

/**
 * Tells whether a value fits a setting: a theme that a player may choose for `theme`, `true` or
 * `false` for every other setting.
 *
 * @param {object} params
 * @param {unknown} params.key The name of the setting, one of the keys of `DEFAULT_SETTINGS`.
 * @param {unknown} params.value The value to check.
 * @returns {boolean} Whether the setting may take the value; `false` for an unknown setting.
 * @example
 * isSettingValue({ key: 'theme', value: 'system' }); // true
 * isSettingValue({ key: 'showsCoordinates', value: 'true' }); // false
 */
export function isSettingValue({ key, value } = {}) {
  if (key === 'theme') return isThemePreference(value);
  return SWITCH_SETTING_KEYS.includes(key) && typeof value === 'boolean';
}

/**
 * Tells whether a value is an object whose fields can be read as settings: not `null`, not an
 * array.
 *
 * @param {unknown} value Any value.
 * @returns {value is Record<string, unknown>} Whether it is a plain object.
 */
export function isRecord(value) {
  const isObject = typeof value === 'object' && value !== null;
  return isObject && !Array.isArray(value);
}

/**
 * Gives the fields of a value that are settings with a value that they may take, and leaves any
 * other out.
 *
 * @param {unknown} value Any value, such as one read from `localStorage` or from the API.
 * @returns {Readonly<Partial<import('./types.js').Settings>>} The settings, an empty object for
 *   anything but an object.
 * @example
 * pickSettings({ theme: 'light', autoQueen: 'yes', sounds: true }); // { theme: 'light' }
 */
export function pickSettings(value) {
  const fields = isRecord(value) ? value : {};
  const entries = SETTING_KEYS.map((key) => [key, fields[key]]);
  return Object.freeze(
    Object.fromEntries(entries.filter(([key, field]) => isSettingValue({ key, value: field })))
  );
}

/**
 * Gives settings that take the valid fields of some changes over a base: each change that fits its
 * setting replaces it, and any other change is left out.
 *
 * @param {object} params
 * @param {Readonly<import('./types.js').Settings>} [params.settings] The base, the settings of a
 *   first visit without it.
 * @param {unknown} [params.changes] The changes, such as `{ theme: 'light' }`; anything but an
 *   object changes nothing.
 * @returns {Readonly<import('./types.js').Settings>} The new settings, every field set.
 * @example
 * mergeSettings({ settings: DEFAULT_SETTINGS, changes: { autoQueen: true, theme: 'sepia' } });
 * // { ...DEFAULT_SETTINGS, autoQueen: true }
 */
export function mergeSettings({ settings = DEFAULT_SETTINGS, changes } = {}) {
  const base = isRecord(settings) ? settings : DEFAULT_SETTINGS;
  const updates = isRecord(changes) ? changes : {};
  const entries = SETTING_KEYS.map((key) => {
    const change = updates[key];
    if (isSettingValue({ key, value: change })) return [key, change];
    const kept = base[key];
    return [key, isSettingValue({ key, value: kept }) ? kept : DEFAULT_SETTINGS[key]];
  });
  return Object.freeze(Object.fromEntries(entries));
}

/**
 * Reads a JSON text.
 *
 * @param {unknown} text The text.
 * @returns {unknown} Its value, or `null` for a text that is not JSON and for anything but a text.
 */
export function parseJson(text) {
  if (typeof text !== 'string') return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

/**
 * Reads the on and off settings that `localStorage` keeps as JSON, field by field: a field that
 * fits its setting is kept, any other takes the value of a first visit. So an object of an older
 * shape, which lacks a setting added since or holds one removed since, keeps the settings that
 * still exist.
 *
 * @param {unknown} text The kept text, `null` when nothing is kept.
 * @returns {Pick<import('./types.js').Settings, 'showsCoordinates' | 'showsLegalMoves' |
 *   'autoQueen' | 'flipsBoardInLocalGame' | 'reducesMotion'>} The settings, those of a first
 *   visit for a missing text, one that is not JSON or JSON that is not an object.
 * @example
 * parseStoredSettings('{"version":1,"autoQueen":true}').autoQueen; // true
 * parseStoredSettings('{"autoQueen":"yes"}').autoQueen; // false
 */
export function parseStoredSettings(text) {
  const kept = parseJson(text);
  const fields = isRecord(kept) ? kept : {};
  return Object.fromEntries(
    SWITCH_SETTING_KEYS.map((key) => {
      const value = fields[key];
      return [key, isSettingValue({ key, value }) ? value : DEFAULT_SETTINGS[key]];
    })
  );
}

/**
 * Writes the on and off settings as the JSON that `localStorage` keeps, with the version of their
 * shape. The theme stays out: its own key keeps it.
 *
 * @param {Readonly<import('./types.js').Settings>} settings The settings, which `mergeSettings`
 *   gives with every field set.
 * @returns {string} The JSON text.
 * @example
 * serializeSettings(DEFAULT_SETTINGS);
 * // '{"version":1,"showsCoordinates":true,"showsLegalMoves":true,"autoQueen":false,...}'
 */
export function serializeSettings(settings) {
  const fields = SWITCH_SETTING_KEYS.map((key) => [key, settings[key]]);
  return JSON.stringify({ version: SETTINGS_VERSION, ...Object.fromEntries(fields) });
}

/**
 * Reads what the device asks for: its theme and whether it reduces motion.
 *
 * @returns {Readonly<import('./types.js').DevicePreferences>} The wishes of the device.
 */
export function readDevicePreferences() {
  return Object.freeze({ theme: readDeviceTheme(), reducesMotion: readDeviceReducesMotion() });
}

/**
 * Gives the theme to show: the one the player chose, or the one of the device for `'system'`.
 *
 * @param {Readonly<import('./types.js').SettingsState>} state The settings and the device.
 * @returns {'dark' | 'light'} The theme.
 * @example
 * getShownTheme({ settings: { theme: 'system' }, device: { theme: 'light' } }); // 'light'
 */
export function getShownTheme({ settings, device }) {
  const followsDevice = settings.theme === THEME_PREFERENCES.system;
  return followsDevice ? device.theme : settings.theme;
}

/**
 * Tells whether every effect becomes a fade: when the player asks for it, or the device does.
 *
 * @param {Readonly<import('./types.js').SettingsState>} state The settings and the device.
 * @returns {boolean} Whether the motion is reduced.
 */
export function getReducesMotion({ settings, device }) {
  return settings.reducesMotion || device.reducesMotion;
}
