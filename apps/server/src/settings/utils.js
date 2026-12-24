import { isPlainObject } from '../utils/objects.js';
import { SETTING_VALUES } from './constants.js';

/**
 * Tells whether a setting exists and may take a value.
 *
 * @param {object} params
 * @param {string} params.key The name of the setting.
 * @param {unknown} params.value The value.
 * @returns {boolean} Whether it is one of its `SETTING_VALUES`.
 */
function isSettingValue({ key, value }) {
  return Object.hasOwn(SETTING_VALUES, key) && SETTING_VALUES[key].includes(value);
}

/**
 * Tells whether a value of a JSON body holds settings only, each with a value that it may take.
 *
 * @param {unknown} value The value, of any type.
 * @returns {value is Record<string, string | boolean>} Whether the account may keep them all; an
 *   empty object holds no setting and passes.
 * @example
 * areSettings({ theme: 'light', autoQueen: true }); // true
 * areSettings({ theme: 'sepia' }); // false
 * areSettings({ sounds: true }); // false
 */
export function areSettings(value) {
  if (!isPlainObject(value)) return false;
  return Object.entries(value).every(([key, setting]) => isSettingValue({ key, value: setting }));
}
