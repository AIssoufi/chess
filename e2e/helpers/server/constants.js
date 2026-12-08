/** The host the preview server listens on, an IPv4 address so it never resolves to `::1`. */
export const PREVIEW_HOST = '127.0.0.1';

/** The port that asks the system for any free port. */
export const ANY_FREE_PORT = 0;

/** The `_headers` file of the static assets, which the Worker reads. */
export const HEADERS_FILE = new URL('../../../app/public/_headers', import.meta.url);

/** The URL pattern of `_headers` whose headers the Worker sends with every page. */
export const EVERY_PAGE_PATTERN = '/*';

/** The URL pattern of `_headers` whose headers the Worker sends with the hashed files of Vite. */
export const HASHED_ASSETS_PATTERN = '/assets/*';

/** The separator between the name and the value of a header line of `_headers`. */
export const HEADER_LINE_SEPARATOR = ':';

/** The name of the Content Security Policy header. */
export const CSP_HEADER_NAME = 'Content-Security-Policy';
