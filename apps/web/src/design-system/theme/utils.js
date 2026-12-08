import { DEFAULT_THEME, LIGHT_SCHEME_QUERY, THEME_ATTRIBUTE, THEMES } from './constants.js';

/** The values of `THEMES`, which `isTheme` accepts. */
const THEME_VALUES = Object.freeze(Object.values(THEMES));

/**
 * Tells whether a value is one of the two themes, written exactly as `THEMES` writes it.
 *
 * @param {unknown} value Any value, such as one read from `localStorage`.
 * @returns {value is 'dark' | 'light'} Whether it is `'dark'` or `'light'`.
 */
export function isTheme(value) {
  return THEME_VALUES.includes(value);
}

/**
 * Reads the theme that the device asks for: light when it matches the light scheme, dark
 * otherwise, also when it matches no scheme or the browser has no `matchMedia`. Current browsers
 * match the light scheme on a device that states nothing, so such a device gets the light theme.
 *
 * @returns {'dark' | 'light'} The theme of the device.
 */
export function readDeviceTheme() {
  const canQuery = typeof window.matchMedia === 'function';
  const prefersLight = canQuery && window.matchMedia(LIGHT_SCHEME_QUERY).matches;
  return prefersLight ? THEMES.light : DEFAULT_THEME;
}

/**
 * Reads the theme that the page shows: the `data-theme` of `<html>`, or, before the app sets it,
 * the theme of the device, which `tokens.css` paints until then.
 *
 * @returns {'dark' | 'light'} The theme shown.
 */
export function readShownTheme() {
  const theme = document.documentElement.getAttribute(THEME_ATTRIBUTE);
  return isTheme(theme) ? theme : readDeviceTheme();
}

/**
 * Gives the theme that a switch from a theme leads to: light from dark, dark from light.
 *
 * @param {unknown} theme The theme to leave; any other value counts as the default theme, which
 *   `applyTheme` shows for it.
 * @returns {'dark' | 'light'} The other theme.
 */
export function getOtherTheme(theme) {
  const isLight = theme === THEMES.light;
  return isLight ? THEMES.dark : THEMES.light;
}

/**
 * Shows a theme, by setting `data-theme` on `<html>`, which the blocks of `tokens.css` match.
 *
 * @param {unknown} theme The theme; any other value shows the default theme.
 * @returns {'dark' | 'light'} The theme shown.
 */
export function applyTheme(theme) {
  const shownTheme = isTheme(theme) ? theme : DEFAULT_THEME;
  document.documentElement.setAttribute(THEME_ATTRIBUTE, shownTheme);
  return shownTheme;
}
