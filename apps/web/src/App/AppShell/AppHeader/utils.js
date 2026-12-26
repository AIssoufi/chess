import { matchPath } from 'react-router';
import { SUB_PAGES } from './constants.js';

/**
 * Finds the sub-page that an address shows, as React Router matches it: with or without a slash at
 * its end, in any case.
 *
 * @param {unknown} pathname The path of the address, such as `/profil/historique`.
 * @returns {import('./constants.js').SubPage | null} What its header shows on a phone; `null` for
 *   any other screen, and for a value that is not a string.
 * @example
 * getSubPage('/profil/historique'); // { path: '/profil/historique', title: 'Historique', … }
 * getSubPage('/'); // null
 */
export function getSubPage(pathname) {
  if (typeof pathname !== 'string') return null;
  return SUB_PAGES.find(({ path }) => matchPath(path, pathname) !== null) ?? null;
}
