import { createServer } from 'node:net';
import {
  ANY_FREE_PORT,
  API_PATH_PREFIX,
  FAILED_RESOURCE_ERROR_START,
  HEADER_LINE_SEPARATOR,
  NOT_FOUND_RESOURCE_ERROR,
  PREVIEW_HOST,
} from './constants.js';

/**
 * Opens a server on a port of `PREVIEW_HOST` that the system picks.
 *
 * @returns {Promise<import('node:net').Server>} The server, listening.
 */
function listenOnFreePort() {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.on('error', reject);
    server.listen(ANY_FREE_PORT, PREVIEW_HOST, () => resolve(server));
  });
}

/**
 * Closes a server.
 *
 * @param {import('node:net').Server} server The server, listening.
 * @returns {Promise<void>} Resolves once it is closed.
 */
function closeServer(server) {
  return new Promise((resolve) => server.close(() => resolve()));
}

/**
 * Asks the system for TCP ports that nothing listens on, by opening a server on port 0 for each
 * one, all at the same time so that no two get the same port, then closing them.
 *
 * @param {number} count How many ports.
 * @returns {Promise<number[]>} As many distinct free ports of `PREVIEW_HOST`, none for a count
 *   that is not a positive integer.
 */
export async function findFreePorts(count) {
  const isPositiveCount = Number.isInteger(count) && count > 0;
  if (!isPositiveCount) return [];

  const servers = [];
  try {
    for (let index = 0; index < count; index += 1) servers.push(await listenOnFreePort());
    return servers.map((server) => server.address().port);
  } finally {
    await Promise.all(servers.map(closeServer));
  }
}

/**
 * Reads the rules of a Cloudflare `_headers` file: each unindented line is a URL pattern, and the
 * indented lines below it are its headers. A pattern written twice keeps the headers of both
 * blocks, since Cloudflare applies every block that matches.
 *
 * @param {string} text Content of the file.
 * @returns {Map<string, string[]>} The header lines of each URL pattern, trimmed.
 */
export function parseHeaderRules(text) {
  const rules = new Map();
  let headers = [];

  for (const line of text.split('\n')) {
    const isSkipped = line.trim() === '' || line.trim().startsWith('#');
    if (isSkipped) continue;

    const isUrlPattern = !/^\s/.test(line);
    if (isUrlPattern) {
      const pattern = line.trim();
      headers = rules.get(pattern) ?? [];
      rules.set(pattern, headers);
    } else {
      headers.push(line.trim());
    }
  }

  return rules;
}

/**
 * Returns the value of a header among the header lines of a `_headers` rule.
 *
 * @param {object} params
 * @param {string[]} [params.headers] The header lines of a URL pattern, as `parseHeaderRules`
 *   gives them.
 * @param {string} params.name The header name, in any case.
 * @returns {string | null} The value of the first line that sets the header, trimmed, or `null`
 *   when no line sets it, the name is empty or the header lines are not a list.
 */
export function findHeaderValue({ headers = [], name }) {
  const isNamed = typeof name === 'string' && name !== '';
  const hasHeaders = Array.isArray(headers);
  if (!isNamed || !hasHeaders) return null;

  const prefix = `${name.toLowerCase()}:`;
  const line = headers.find((header) => header.toLowerCase().startsWith(prefix));
  return line === undefined ? null : line.slice(prefix.length).trim();
}

/**
 * Splits a header line of `_headers` into its name and its value, at the first colon, since a
 * value may hold colons of its own, such as the URLs of a policy.
 *
 * @param {string} line A header line, such as `X-Content-Type-Options: nosniff`.
 * @returns {{ name: string, value: string } | null} Its name and its value, trimmed, or `null`
 *   when the line is not a string, has no colon or no name before it.
 * @example
 * splitHeaderLine('Referrer-Policy: strict-origin-when-cross-origin');
 * // { name: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' }
 */
export function splitHeaderLine(line) {
  if (typeof line !== 'string') return null;

  const separatorIndex = line.indexOf(HEADER_LINE_SEPARATOR);
  const name = line.slice(0, separatorIndex).trim();
  const hasName = separatorIndex !== -1 && name !== '';
  if (!hasName) return null;

  return { name, value: line.slice(separatorIndex + 1).trim() };
}

/**
 * Lists the header lines of a `_headers` rule that a response does not carry with the same value.
 *
 * @param {object} params
 * @param {Record<string, string>} [params.headers] The headers of the response, as Playwright
 *   gives them: names in lowercase.
 * @param {string[]} [params.lines] The header lines of a URL pattern, as `parseHeaderRules`
 *   gives them.
 * @returns {string[]} The lines whose header is missing or has another value, a line that is not
 *   a header included; none when the response carries them all.
 * @example
 * findMissingHeaders({
 *   headers: { 'x-content-type-options': 'nosniff' },
 *   lines: ['X-Content-Type-Options: nosniff', 'Referrer-Policy: same-origin'],
 * });
 * // ['Referrer-Policy: same-origin']
 */
export function findMissingHeaders({ headers = {}, lines = [] }) {
  const hasLines = Array.isArray(lines);
  if (!hasLines) return [];

  const sentHeaders = headers ?? {};
  return lines.filter((line) => {
    const header = splitHeaderLine(line);
    if (header === null) return true;

    return sentHeaders[header.name.toLowerCase()] !== header.value;
  });
}

/**
 * Tells whether a console error only reports a page that the site answered with 404 on purpose,
 * the page of an unknown path, which shows « Page introuvable »: the browser logs the status of the
 * page as an error, though the page loads and runs as any other.
 *
 * @param {object} params
 * @param {unknown} params.text The text of the console error.
 * @param {unknown} params.url The address of the resource that the error is about, as the
 *   `location()` of the message gives it.
 * @param {Iterable<string>} [params.notFoundPages] The addresses of the pages that the site
 *   answered with 404.
 * @returns {boolean} Whether the error is the 404 message of one of these pages; `false` for any
 *   other error, and for a 404 of another resource, such as a missing script or picture.
 * @example
 * isNotFoundPageError({
 *   text: NOT_FOUND_RESOURCE_ERROR,
 *   url: 'http://127.0.0.1:4173/salon',
 *   notFoundPages: ['http://127.0.0.1:4173/salon'],
 * }); // true
 */
export function isNotFoundPageError({ text, url, notFoundPages = [] }) {
  const isNotFoundMessage = text === NOT_FOUND_RESOURCE_ERROR;
  const isNotFoundPage = [...(notFoundPages ?? [])].includes(url);
  return isNotFoundMessage && isNotFoundPage;
}

/**
 * Tells whether an address is one of the API of the Worker, under `/api/`, rather than a page of
 * the app.
 *
 * @param {unknown} url An absolute address, such as that of a response.
 * @returns {boolean} Whether its path starts with `/api/`; `false` for a value that is not an
 *   absolute address.
 * @example
 * isApiUrl('http://127.0.0.1:4173/api/auth/verify-email?token=abc'); // true
 */
export function isApiUrl(url) {
  try {
    return new URL(url).pathname.startsWith(API_PATH_PREFIX);
  } catch {
    return false;
  }
}

/**
 * Tells whether a console error only reports the error status of an answer of the API that the
 * browser opened as a page, as it does for a link of an e-mail: the Worker of the browser tests
 * has no secret, so the API answers such a link with 503.
 *
 * @param {object} params
 * @param {unknown} params.text The text of the console error.
 * @param {unknown} params.url The address of the resource that the error is about, as the
 *   `location()` of the message gives it.
 * @param {Iterable<string>} [params.apiPages] The addresses of the API that the browser opened as
 *   pages.
 * @returns {boolean} Whether the error is the status message of one of these pages; `false` for any
 *   other error, and for an error status of the API that a script of the page asked for.
 * @example
 * isApiPageError({
 *   text: `${FAILED_RESOURCE_ERROR_START}503 (Service Unavailable)`,
 *   url: 'http://127.0.0.1:4173/api/auth/verify-email?token=abc',
 *   apiPages: ['http://127.0.0.1:4173/api/auth/verify-email?token=abc'],
 * }); // true
 */
export function isApiPageError({ text, url, apiPages = [] }) {
  const isStatusMessage = typeof text === 'string' && text.startsWith(FAILED_RESOURCE_ERROR_START);
  const isApiPage = [...(apiPages ?? [])].includes(url);
  return isStatusMessage && isApiPage;
}

/**
 * Tells whether a console error only reports the error status of an answer of the API that the test
 * announced, such as the refusal of a wrong password.
 *
 * @param {object} params
 * @param {unknown} params.text The text of the console error.
 * @param {unknown} params.url The address of the resource that the error is about, as the
 *   `location()` of the message gives it.
 * @param {Iterable<string>} [params.refusedPaths] The paths of the API whose refusal the test
 *   expects.
 * @returns {boolean} Whether the error is the status message of one of these paths; `false` for any
 *   other error, and for any other path of the API.
 * @example
 * isRefusedApiError({
 *   text: `${FAILED_RESOURCE_ERROR_START}401 (Unauthorized)`,
 *   url: 'http://127.0.0.1:4173/api/auth/sign-in/email',
 *   refusedPaths: ['/api/auth/sign-in/email'],
 * }); // true
 */
export function isRefusedApiError({ text, url, refusedPaths = [] }) {
  const isStatusMessage = typeof text === 'string' && text.startsWith(FAILED_RESOURCE_ERROR_START);
  const isRefusedPath = [...(refusedPaths ?? [])].includes(URL.parse(url)?.pathname);
  return isStatusMessage && isRefusedPath;
}
