import { vi } from 'vitest';
import { LIGHT_SCHEME_QUERY } from './constants.js';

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
