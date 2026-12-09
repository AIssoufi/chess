import { ROUTE_PATHS } from '../../../web/src/routes/constants.js';

/** The path of the page of the React app among the static assets, which serves every route. */
export const APP_PAGE_PATH = '/';

/**
 * The paths of the routes of the app, each in its canonical form: lowercase, without a trailing
 * slash. The app shows its screen for them; it shows « Page introuvable » for any other path.
 */
export const APP_ROUTE_PATHS = Object.freeze(Object.values(ROUTE_PATHS));

/** The HTTP status of the page of the app: found for a route of the app, not found otherwise. */
export const PAGE_STATUSES = Object.freeze({ found: 200, notFound: 404 });

/** The slashes at the end of a path, which React Router ignores when it matches a route. */
export const TRAILING_SLASHES_PATTERN = /\/+$/;

/** The separator of the segments of a path. */
export const PATH_SEPARATOR = '/';
