/**
 * The Worker entry. Cloudflare serves a request that matches a static asset, or a page navigation
 * to an unknown path, from the assets without running this code; the other requests reach it, such
 * as a `fetch` or a `curl` of an unknown path, and get the same answer from the assets binding.
 */
export default {
  /**
   * @param {Request} request The request that matched no static asset.
   * @param {{ ASSETS: { fetch: (request: Request) => Promise<Response> } }} env The bindings of
   *   the Worker.
   * @returns {Promise<Response>} The answer of the static assets: the 404 page of an unknown path.
   */
  fetch(request, env) {
    return env.ASSETS.fetch(request);
  },
};
