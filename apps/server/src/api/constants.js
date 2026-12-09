/** The start of every path of the API, which always reaches the code of the Worker. */
export const API_PATH_PREFIX = '/api/';

/** The HTTP statuses that the API answers with. */
export const API_STATUSES = Object.freeze({
  ok: 200,
  badRequest: 400,
  unauthorized: 401,
  notFound: 404,
  methodNotAllowed: 405,
  conflict: 409,
  unsupportedMediaType: 415,
  serviceUnavailable: 503,
});

/**
 * The codes of the errors of the API, in the `code` of their JSON body, as Better Auth writes its
 * own; the app turns them into French messages.
 */
export const API_ERROR_CODES = Object.freeze({
  notFound: 'NOT_FOUND',
  methodNotAllowed: 'METHOD_NOT_ALLOWED',
  unauthorized: 'UNAUTHORIZED',
  unsupportedMediaType: 'UNSUPPORTED_MEDIA_TYPE',
  invalidBody: 'INVALID_BODY',
  accountsUnavailable: 'ACCOUNTS_UNAVAILABLE',
});

/** The media type of a JSON body, which a request that sends one must declare. */
export const JSON_MEDIA_TYPE = 'application/json';

/**
 * The headers of every answer of the API, which `_headers` cannot set on a response that the code
 * of the Worker builds: no cache, since each answer belongs to one player, and no guess of the
 * type of the body by the browser.
 */
export const API_HEADERS = Object.freeze({
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
});
