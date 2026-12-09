import { serveApi } from './api/serveApi.js';
import { isApiPath } from './api/utils.js';
import { APP_PAGE_PATH } from './pages/constants.js';
import { getPageStatus } from './pages/utils.js';

export { PasswordHasher } from './passwords/PasswordHasher.js';

/**
 * The Worker entry. Cloudflare serves a request that matches a static asset, such as the page of
 * the React app at `/`, its scripts or its icons, without running this code; every other request
 * reaches it, a navigation to a route of the app such as `/partie/locale` among them. The Worker
 * answers it with the page of the app, which shows the screen of the route, or « Page
 * introuvable » with the status 404 for a path that the app does not know. The API, under `/api/`,
 * gets its own answers: the accounts of phase 3 (ADR 0016) and a JSON 404 elsewhere.
 */
export default {
  /**
   * @param {Request} request The request that matched no static asset.
   * @param {import('./auth/utils.js').WorkerEnv} env The bindings of the Worker.
   * @returns {Promise<Response>} The answer of the API for a path under `/api/`; otherwise the page
   *   of the app, with the headers of `_headers`: 200 for a route of the app, 404 for any other
   *   path; or the answer of the static assets when they refuse the request, such as 405 for a
   *   `POST`.
   */
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (isApiPath(pathname)) return serveApi({ request, env });

    const pageUrl = new URL(APP_PAGE_PATH, request.url);
    const page = await env.ASSETS.fetch(new Request(pageUrl, request));
    if (!page.ok) return page;

    return new Response(page.body, { status: getPageStatus(pathname), headers: page.headers });
  },
};
