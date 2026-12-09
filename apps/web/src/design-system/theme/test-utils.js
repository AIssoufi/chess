import { vi } from 'vitest';
import {
  LIGHT_SCHEME_QUERY,
  THEME_COLOR_ATTRIBUTE,
  THEME_COLOR_SELECTOR,
  THEME_COLORS,
  THEMES,
} from './constants.js';

/** The media query of the `theme-color` of index.html for a device set to a dark appearance. */
const DARK_SCHEME_QUERY = '(prefers-color-scheme: dark)';

/**
 * Puts in `<head>` the two `theme-color` elements of index.html, each with the color of the theme
 * of its appearance, until `removeThemeColorElements` takes them out.
 *
 * @returns {HTMLMetaElement[]} The elements, that of the dark appearance first.
 */
export function addThemeColorElements() {
  const appearances = [
    { query: DARK_SCHEME_QUERY, color: THEME_COLORS[THEMES.dark] },
    { query: LIGHT_SCHEME_QUERY, color: THEME_COLORS[THEMES.light] },
  ];
  return appearances.map(({ query, color }) => {
    const element = document.createElement('meta');
    element.setAttribute('name', 'theme-color');
    element.setAttribute(THEME_COLOR_ATTRIBUTE, color);
    element.setAttribute('media', query);
    document.head.append(element);
    return element;
  });
}

/** Takes every `theme-color` element out of the page. */
export function removeThemeColorElements() {
  for (const element of document.querySelectorAll(THEME_COLOR_SELECTOR)) element.remove();
}

/**
 * Reads the color of each `theme-color` element of the page.
 *
 * @returns {(string | null)[]} The colors, in document order.
 */
export function readThemeColors() {
  return [...document.querySelectorAll(THEME_COLOR_SELECTOR)].map((element) =>
    element.getAttribute(THEME_COLOR_ATTRIBUTE)
  );
}

/** The appearances a device can state, as the tests of the theme give them to `matchMedia`. */
export const DEVICE_APPEARANCES = Object.freeze({
  light: 'light',
  dark: 'dark',
  none: 'none',
});

/**
 * Makes `matchMedia` answer as a device of the given appearance: only a light device matches the
 * light scheme query, and a device that states nothing matches no scheme query.
 *
 * @param {string} appearance One of `DEVICE_APPEARANCES`.
 */
export function stubDeviceAppearance(appearance) {
  vi.stubGlobal('matchMedia', (query) => ({
    matches: query === LIGHT_SCHEME_QUERY && appearance === DEVICE_APPEARANCES.light,
    media: query,
  }));
}

/**
 * Puts in place of `localStorage` a storage whose reads and writes throw, as a full storage or one
 * that the browser refuses after the page opened does, until `vi.unstubAllGlobals` puts it back.
 */
export function stubFailingStorage() {
  const fail = () => {
    throw new DOMException('The quota has been exceeded.', 'QuotaExceededError');
  };
  vi.stubGlobal('localStorage', { getItem: fail, setItem: fail, removeItem: fail });
}

/**
 * Makes any access to `localStorage` throw, as a browser that blocks the storage of the site does,
 * until `restoreLocalStorage` puts it back.
 *
 * @returns {() => void} The function that puts the storage back.
 */
export function blockLocalStorage() {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    get() {
      throw new DOMException('The storage of this site is blocked.', 'SecurityError');
    },
  });
  return () => Object.defineProperty(globalThis, 'localStorage', original);
}
