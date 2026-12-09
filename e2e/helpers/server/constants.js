/** The host the preview server listens on, an IPv4 address so it never resolves to `::1`. */
export const PREVIEW_HOST = '127.0.0.1';

/**
 * The address of the site in the browser tests: the preview of the Worker, on the port that
 * `playwright.config.js` picks and shares with its workers through `E2E_PORT`.
 */
export const SITE_URL = `http://${PREVIEW_HOST}:${process.env.E2E_PORT}/`;

/** The port that asks the system for any free port. */
export const ANY_FREE_PORT = 0;

/** The `_headers` file of the static assets, which the Worker reads. */
export const HEADERS_FILE = new URL('../../../apps/web/public/_headers', import.meta.url);

/** The URL pattern of `_headers` whose headers the Worker sends with every page. */
export const EVERY_PAGE_PATTERN = '/*';

/** The URL pattern of `_headers` whose headers the Worker sends with the hashed files of Vite. */
export const HASHED_ASSETS_PATTERN = '/assets/*';

/** The separator between the name and the value of a header line of `_headers`. */
export const HEADER_LINE_SEPARATOR = ':';

/** The name of the Content Security Policy header. */
export const CSP_HEADER_NAME = 'Content-Security-Policy';

/** The HTTP status of a path that the site does not know, whose page shows « Page introuvable ». */
export const NOT_FOUND_STATUS = 404;

/**
 * The start of the console error that Chromium and WebKit log for a resource answered with an
 * error status, a page included, which Firefox does not log; the status and its reason follow.
 */
export const FAILED_RESOURCE_ERROR_START =
  'Failed to load resource: the server responded with a status of ';

/**
 * The paths of the API of the Worker, whose answers are JSON or the redirects of the links of the
 * e-mails, never a page of the app.
 */
export const API_PATH_PREFIX = '/api/';

/**
 * The console error that Chromium and WebKit log for a resource answered with 404, a page
 * included, which Firefox does not log.
 */
export const NOT_FOUND_RESOURCE_ERROR = `${FAILED_RESOURCE_ERROR_START}404 (Not Found)`;
