import { matchPath } from 'react-router';
import { CURRENT_PAGE, CURRENT_SECTION } from './constants.js';

/**
 * Tells whether a path of the address bar is that of a route, as the router matches it: whole,
 * whatever the case, a trailing slash aside.
 *
 * @param {object} params
 * @param {string} params.path The path of the route.
 * @param {string} params.pathname The path of the address bar.
 * @returns {boolean} Whether the route matches it.
 */
function matchesRoute({ path, pathname }) {
  return matchPath(path, pathname) !== null;
}

/**
 * Gives the `aria-current` of a link of the main navigation: `'page'` on the screen it leads to,
 * `'true'` on another screen of its section, nothing elsewhere.
 *
 * @param {object} params
 * @param {Partial<import('./constants.js').NavItem> | null} [params.item] The entry of the link.
 * @param {unknown} [params.pathname] The path of the address bar.
 * @returns {'page' | 'true' | undefined} The value of `aria-current`, or `undefined` to leave the
 *   attribute out, also for a missing entry or a path that is not a string.
 * @example
 * getNavLinkCurrent({ item: NAV_ITEMS[0], pathname: '/' }); // 'page'
 * getNavLinkCurrent({ item: NAV_ITEMS[0], pathname: '/partie/locale' }); // 'true'
 * getNavLinkCurrent({ item: NAV_ITEMS[0], pathname: '/salon' }); // undefined
 */
export function getNavLinkCurrent({ item, pathname } = {}) {
  const canMatch = typeof pathname === 'string' && typeof item?.path === 'string';
  if (!canMatch) return undefined;

  if (matchesRoute({ path: item.path, pathname })) return CURRENT_PAGE;

  const sectionPaths = Array.isArray(item.sectionPaths) ? item.sectionPaths : [];
  const isInSection = sectionPaths.some((path) => matchesRoute({ path, pathname }));
  return isInSection ? CURRENT_SECTION : undefined;
}
