import { forgetTheme, readStoredTheme, storeTheme } from '../design-system/theme/storage.js';
import { SETTINGS_STORAGE_KEY, THEME_PREFERENCES } from './constants.js';
import { mergeSettings, parseStoredSettings, serializeSettings } from './utils.js';

/**
 * Reads the text kept under the key of the settings.
 *
 * @returns {string | null} The text, or `null` when none is kept and when the storage is missing
 *   or refuses the access, as with blocked cookies.
 */
function readSettingsText() {
  try {
    return localStorage.getItem(SETTINGS_STORAGE_KEY);
  } catch {
    return null;
  }
}

/**
 * Reads the settings that the visitor chose, which `localStorage` keeps: the theme under its own
 * key, the others under `SETTINGS_STORAGE_KEY`. A setting that is not kept, or whose kept value
 * does not fit, takes the value of a first visit, as every setting does when the storage is
 * missing or refused.
 *
 * @returns {Readonly<import('./types.js').Settings>} The settings, every field set.
 */
export function readStoredSettings() {
  const theme = readStoredTheme() ?? THEME_PREFERENCES.system;
  return mergeSettings({ changes: { ...parseStoredSettings(readSettingsText()), theme } });
}

/**
 * Keeps the theme that the player chose: forgets it for `'system'`, so that the page follows the
 * device, as on a first visit.
 *
 * @param {import('./types.js').ThemePreference} theme The theme.
 * @returns {boolean} Whether the storage holds the choice.
 */
function storeThemePreference(theme) {
  const followsDevice = theme === THEME_PREFERENCES.system;
  return followsDevice ? forgetTheme() : storeTheme(theme);
}

/**
 * Keeps the settings for the next visits, in place of those kept before.
 *
 * @param {Readonly<import('./types.js').Settings>} settings The settings, which `mergeSettings`
 *   gives with every field set.
 * @returns {boolean} Whether the storage kept them all: `false` for a storage that is full, missing
 *   or refused, which may keep nothing.
 */
export function storeSettings(settings) {
  const isThemeStored = storeThemePreference(settings.theme);
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, serializeSettings(settings));
    return isThemeStored;
  } catch {
    return false;
  }
}
