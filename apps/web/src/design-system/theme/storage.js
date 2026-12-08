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
