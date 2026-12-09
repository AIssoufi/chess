import { API_HEADERS, API_PATH_PREFIX, JSON_MEDIA_TYPE } from './constants.js';
import { isPlainObject } from '../utils/objects.js';

/**
 * Tells whether a path belongs to the API.
 *
 * @param {string} pathname The path of a request.
 * @returns {boolean} Whether it starts with `/api/`.
 * @example
 * isApiPath('/api/me'); // true
 * isApiPath('/apidocs'); // false
 */
export function isApiPath(pathname) {
  return pathname.startsWith(API_PATH_PREFIX);
}

/**
 * Gives a response the headers of every answer of the API, over its own.
 *
 * @param {Response} response The answer, such as one of Better Auth, whose headers may be
 *   immutable.
 * @returns {Response} A copy of the answer with `API_HEADERS`.
 */
export function withApiHeaders(response) {
  const copy = new Response(response.body, response);
  for (const [name, value] of Object.entries(API_HEADERS)) copy.headers.set(name, value);
  return copy;
}

/**
 * Answers with a JSON body and the headers of the API.
 *
 * @param {object} params
 * @param {unknown} params.body The value to send as JSON.
 * @param {number} params.status The HTTP status.
 * @param {Record<string, string>} [params.headers] More headers, such as `Allow`.
 * @returns {Response} The answer.
 */
export function jsonResponse({ body, status, headers = {} }) {
  return withApiHeaders(Response.json(body, { status, headers }));
}

/**
 * Answers with an error of the API: its code in a JSON body, as Better Auth writes its own.
 *
 * @param {object} params
 * @param {string} params.code The code of the error, from `API_ERROR_CODES`.
 * @param {number} params.status The HTTP status.
 * @param {Record<string, string>} [params.headers] More headers, such as `Allow`.
 * @returns {Response} The answer.
 * @example
 * errorResponse({ code: 'UNAUTHORIZED', status: 401 }); // 401 { "code": "UNAUTHORIZED" }
 */
export function errorResponse({ code, status, headers }) {
  return jsonResponse({ body: { code }, status, headers });
}

/**
 * Tells whether a request declares a JSON body, whatever its parameters, such as `charset`.
 *
 * @param {Request} request The request.
 * @returns {boolean} Whether its `Content-Type` is `application/json`.
 */
export function hasJsonBody(request) {
  const [mediaType] = (request.headers.get('Content-Type') ?? '').split(';');
  return mediaType.trim().toLowerCase() === JSON_MEDIA_TYPE;
}

/**
 * Reads the JSON body of a request as an object.
 *
 * @param {Request} request The request.
 * @returns {Promise<Record<string, unknown> | null>} The body, or `null` when it is not valid JSON
 *   or not an object, such as an array or a number.
 */
export async function readJsonObject(request) {
  try {
    const body = await request.json();
    return isPlainObject(body) ? body : null;
  } catch {
    return null;
  }
}
