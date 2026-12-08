import { readStoredTheme, storeTheme } from './storage.js';
import { applyTheme, isTheme, readDeviceTheme } from './utils.js';

/**
 * Gives the theme to show: the one the player chose, kept in `localStorage`, or else the one of the
 * device, as on a first visit.
 *
 * @returns {'dark' | 'light'} The theme.
 */
export function resolveTheme() {
  return readStoredTheme() ?? readDeviceTheme();
}

/**
 * Shows the theme of the page when it loads: the one the player chose, or the one of the device.
 * The page calls it once, before it renders.
 *
 * @returns {'dark' | 'light'} The theme shown.
 */
export function initTheme() {
  return applyTheme(resolveTheme());
}

/**
 * Shows the theme that the player chose and keeps it for the next visits. A storage that keeps
 * nothing still lets the theme show until the page is left.
 *
 * @param {unknown} theme The theme; any other value changes nothing.
 * @returns {'dark' | 'light' | null} The theme shown, or `null` for a value that is not a theme.
 */
export function chooseTheme(theme) {
  if (!isTheme(theme)) return null;

  storeTheme(theme);
  return applyTheme(theme);
}
