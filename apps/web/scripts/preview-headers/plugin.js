import { readFile } from 'node:fs/promises';
import { HEADERS_FILE } from '../../../../e2e/helpers/server/constants.js';
import { parseHeaderRules } from '../../../../e2e/helpers/server/utils.js';
import { PREVIEW_HEADERS_PLUGIN_NAME } from './constants.js';
import { findPathHeaders, readRequestPath } from './utils.js';

/**
 * Makes the middleware that sets, on each response, the headers that `_headers` gives its path,
 * before the preview serves the file.
 *
 * @param {Map<string, string[]>} rules The rules of `_headers`, as `parseHeaderRules` reads them.
 * @returns {(request: { url?: string }, response: { setHeader: (name: string, value: string)
 *   => unknown }, next: () => void) => void} The middleware, for a Connect server such as that of
 *   `vite preview`.
 */
export function createHeadersMiddleware(rules) {
  return (request, response, next) => {
    const pathname = readRequestPath(request?.url);
    for (const { name, value } of findPathHeaders({ rules, pathname })) {
      response.setHeader(name, value);
    }
    next();
  };
}

/**
 * @typedef {object} PreviewHeadersParams
 * @property {string | URL} [headersFile] The `_headers` file to read, that of the static assets
 *   of the Worker by default.
 */

/**
 * The Vite plugin that makes `vite preview` send the headers of `_headers`, the Content Security
 * Policy among them, as the Worker sends them, so that the browser tests run the build of the app
 * under the policy of the site. The service worker then keeps each file with its headers, and
 * gives them back offline. The dev server sends none.
 *
 * @param {PreviewHeadersParams} [params]
 * @returns {import('vite').Plugin} The plugin.
 */
export function previewHeaders({ headersFile = HEADERS_FILE } = {}) {
  return {
    name: PREVIEW_HEADERS_PLUGIN_NAME,
    async configurePreviewServer(server) {
      const rules = parseHeaderRules(await readFile(headersFile, 'utf8'));
      server.middlewares.use(createHeadersMiddleware(rules));
    },
  };
}
