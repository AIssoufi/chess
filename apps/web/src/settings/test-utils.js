import { vi } from 'vitest';
import { REDUCED_MOTION_QUERY } from '../design-system/motion/constants.js';
import { LIGHT_SCHEME_QUERY } from '../design-system/theme/constants.js';

/**
 * @typedef {object} DeviceMedia
 * @property {(wishes: { isLight?: boolean, reducesMotion?: boolean }) => void} change Changes what
 *   the device asks for, then calls the listeners of each media query whose match changed.
 * @property {() => number} countListeners The number of listeners of the media queries.
 */

/**
 * Makes `matchMedia` answer as a device that asks for a light appearance or not, and for reduced
 * motion or not, with media query lists that call their `change` listeners when `change` changes
 * those wishes, until `vi.unstubAllGlobals` puts `matchMedia` back.
 *
 * @param {object} [wishes]
 * @param {boolean} [wishes.isLight] Whether the device asks for the light appearance.
 * @param {boolean} [wishes.reducesMotion] Whether it asks for reduced motion.
 * @returns {DeviceMedia} The controls of the device.
 */
export function stubDeviceMedia({ isLight = false, reducesMotion = false } = {}) {
  const matches = { [LIGHT_SCHEME_QUERY]: isLight, [REDUCED_MOTION_QUERY]: reducesMotion };
  /** @type {{ query: string, listener: (event: object) => void }[]} */
  let listeners = [];
  vi.stubGlobal('matchMedia', (query) => ({
    get matches() {
      return matches[query] === true;
    },
    media: query,
    addEventListener: (type, listener) => {
      listeners.push({ query, listener });
    },
    removeEventListener: (type, listener) => {
      listeners = listeners.filter((entry) => entry.query !== query || entry.listener !== listener);
    },
  }));

  const change = (next) => {
    const nextMatches = {
      [LIGHT_SCHEME_QUERY]: next.isLight ?? matches[LIGHT_SCHEME_QUERY],
      [REDUCED_MOTION_QUERY]: next.reducesMotion ?? matches[REDUCED_MOTION_QUERY],
    };
    const changedQueries = Object.keys(nextMatches).filter(
      (query) => nextMatches[query] !== matches[query]
    );
    Object.assign(matches, nextMatches);
    for (const { query, listener } of [...listeners]) {
      if (changedQueries.includes(query)) listener({ matches: matches[query], media: query });
    }
  };

  return { change, countListeners: () => listeners.length };
}
