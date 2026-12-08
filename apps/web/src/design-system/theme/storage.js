import { THEME_STORAGE_KEY } from './constants.js';
import { isTheme } from './utils.js';

/**
 * Reads the theme that the player chose, which `localStorage` keeps.
 *
 * @returns {'dark' | 'light' | null} The theme, or `null` when none is kept, when the value kept is
 *   not a theme, and when the storage is missing or refuses the access, as with blocked cookies.
 */
export function readStoredTheme() {
  try {
    const value = localStorage.getItem(THEME_STORAGE_KEY);
    return isTheme(value) ? value : null;
  } catch {
    return null;
  }
}

/**
 * Keeps the theme that the player chose in `localStorage`, in place of the one kept before.
 *
 * @param {unknown} theme The theme.
 * @returns {boolean} Whether the storage kept it: `false` for a value that is not a theme, and for a
 *   storage that is full, missing or refused, which keeps nothing.
 */
export function storeTheme(theme) {
  if (!isTheme(theme)) return false;

  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
    return true;
  } catch {
    return false;
  }
}

/**
 * Forgets the theme that the player chose, so that the page follows the theme of the device again,
 * as on a first visit.
 *
 * @returns {boolean} Whether the storage holds no theme any more: `false` for a storage that is
 *   missing or refused, which may still hold one.
 */
export function forgetTheme() {
  try {
    localStorage.removeItem(THEME_STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}
