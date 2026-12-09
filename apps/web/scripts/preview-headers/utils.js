import { splitHeaderLine } from '../../../../e2e/helpers/server/utils.js';
import { REQUEST_URL_BASE, SPLAT } from './constants.js';

/**
 * @typedef {object} MatchesHeaderPatternParams
 * @property {unknown} pattern A URL pattern of `_headers`, such as `/assets/*`.
 * @property {unknown} pathname The path of a request, such as `/assets/index.js`.
 */

/**
 * Tells whether a URL pattern of `_headers` matches a path, as Cloudflare reads it: a pattern
 * ending with `*` matches every path that starts with what comes before it, any other only its
 * own path. The placeholders of Cloudflare (`:name`), which `_headers` does not use, match nothing.
 *
 * @param {MatchesHeaderPatternParams} params
 * @returns {boolean} Whether the rule of the pattern applies to the path; `false` when either is
 *   not a string or the pattern is empty.
 * @example
 * matchesHeaderPattern({ pattern: '/assets/*', pathname: '/assets/index.js' }); // true
 * matchesHeaderPattern({ pattern: '/assets/*', pathname: '/engine/COPYING' }); // false
 */
export function matchesHeaderPattern({ pattern, pathname }) {
  const areStrings = typeof pattern === 'string' && typeof pathname === 'string';
  if (!areStrings || pattern === '') return false;

  const isSplat = pattern.endsWith(SPLAT);
  if (!isSplat) return pathname === pattern;
  return pathname.startsWith(pattern.slice(0, -SPLAT.length));
}

/**
 * Reads the path of the address that a Node.js server receives, without its query.
 *
 * @param {unknown} url The address of a request, such as `/partie/locale?x=1`.
 * @returns {string} Its path, such as `/partie/locale`, or `/` for an address that is missing or
 *   not a string.
 */
export function readRequestPath(url) {
  if (typeof url !== 'string') return '/';
  return new URL(url, REQUEST_URL_BASE).pathname;
}

/**
 * @typedef {object} FindPathHeadersParams
 * @property {Map<string, string[]>} rules The rules of `_headers`, as `parseHeaderRules` reads
 *   them.
 * @property {string} pathname The path of a request.
 */

/**
 * Lists the headers that `_headers` sets on a path: those of every rule that matches it, in the
 * order of the file, as Cloudflare applies them.
 *
 * @param {FindPathHeadersParams} params
 * @returns {{ name: string, value: string }[]} The name and the value of each header, none for a
 *   path that no rule matches or rules that are not a Map; a line that is not a header is left out.
 */
export function findPathHeaders({ rules, pathname }) {
  const isRuleMap = rules instanceof Map;
  if (!isRuleMap) return [];

  return [...rules]
    .filter(([pattern]) => matchesHeaderPattern({ pattern, pathname }))
    .flatMap(([, lines]) => lines.map(splitHeaderLine))
    .filter((header) => header !== null);
}
