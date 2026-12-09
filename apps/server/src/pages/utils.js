import {
  APP_PAGE_PATH,
  APP_ROUTE_PATHS,
  PAGE_STATUSES,
  PATH_SEPARATOR,
  TRAILING_SLASHES_PATTERN,
} from './constants.js';

/**
 * Decodes the escapes of one segment of a path, as React Router does before it matches a route.
 *
 * @param {string} segment A segment of a path, such as `p%61rametres`.
 * @returns {string} The segment decoded, or as it is when an escape is malformed, such as `%E9`
 *   alone.
 */
function decodeSegment(segment) {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

/**
 * Writes a path in the form that the routes of the app are matched in, as React Router matches
 * them: each segment decoded, lowercase, since a route ignores the case, and without the slashes
 * at its end, the root aside.
 *
 * @param {unknown} pathname The path of a request, such as `/Parametres/`.
 * @returns {string | null} The path in that form, such as `/parametres`, or `null` when the value
 *   is not a path that starts with a slash.
 * @example
 * normalizeRoutePath('/Partie/Locale/'); // '/partie/locale'
 * normalizeRoutePath('/'); // '/'
 * normalizeRoutePath('parametres'); // null
 */
export function normalizeRoutePath(pathname) {
  const isPath = typeof pathname === 'string' && pathname.startsWith(PATH_SEPARATOR);
  if (!isPath) return null;

  const decoded = pathname.split(PATH_SEPARATOR).map(decodeSegment).join(PATH_SEPARATOR);
  const trimmed = decoded.toLowerCase().replace(TRAILING_SLASHES_PATTERN, '');
  return trimmed === '' ? APP_PAGE_PATH : trimmed;
}

/**
 * Tells whether a path is a route of the app, which shows its screen rather than « Page
 * introuvable ».
 *
 * @param {unknown} pathname The path of a request.
 * @returns {boolean} Whether the app has a route for it, whatever its case and its trailing slash.
 * @example
 * isAppRoute('/partie/locale/'); // true
 * isAppRoute('/salon'); // false
 */
export function isAppRoute(pathname) {
  return APP_ROUTE_PATHS.includes(normalizeRoutePath(pathname));
}

/**
 * Gives the HTTP status of the page of the app for a path: 200 for a route of the app, 404 for any
 * other path, whose page shows « Page introuvable ».
 *
 * @param {unknown} pathname The path of a request.
 * @returns {number} The status to answer the page with.
 */
export function getPageStatus(pathname) {
  return isAppRoute(pathname) ? PAGE_STATUSES.found : PAGE_STATUSES.notFound;
}
