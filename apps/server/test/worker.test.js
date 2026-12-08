import { exports } from 'cloudflare:workers';
import { describe, expect, inject, it } from 'vitest';

/** Any host: the Worker answers every host the same way. */
const ORIGIN = 'https://chess.test';

/** The title of the French page that answers an unknown path. */
const NOT_FOUND_TITLE = "<title>Page introuvable | Jeu d'échecs</title>";

/**
 * The headers that `_headers` sets on every page, each as its name and its value, which the
 * Vitest config reads from the file.
 *
 * @type {{ name: string, value: string }[]}
 */
const EVERY_PAGE_HEADERS = inject('everyPageHeaders');

/** The headers that Cloudflare Pages sent by itself, which `_headers` now sets for the Worker. */
const HEADERS_PAGES_SENT = Object.freeze(['X-Content-Type-Options', 'Referrer-Policy']);

/**
 * Asks the Worker itself, as a request that matched no static asset does in production, such as a
 * `fetch` or a `curl` of an unknown path.
 *
 * @param {object} params
 * @param {string} params.route The path, and its query if any.
 * @param {string} [params.method] The method of the request, `GET` by default.
 * @param {Record<string, string>} [params.headers] The headers of the request.
 * @returns {Promise<Response>} The answer of the Worker, redirects not followed.
 */
function fetchWorker({ route, method = 'GET', headers = {} }) {
  return exports.default.fetch(`${ORIGIN}${route}`, { method, headers, redirect: 'manual' });
}

/**
 * Checks that a response carries every header that `_headers` sets on every page, with its value.
 *
 * @param {Response} response The answer of the Worker.
 */
function expectEveryPageHeaders(response) {
  for (const { name, value } of EVERY_PAGE_HEADERS) {
    expect(response.headers.get(name), name).toBe(value);
  }
}

describe('the headers of _headers', () => {
  it('set the Content Security Policy, HSTS and the headers that Pages sent', () => {
    const names = EVERY_PAGE_HEADERS.map(({ name }) => name);

    expect(names).toEqual(
      expect.arrayContaining(['Content-Security-Policy', 'Strict-Transport-Security'])
    );
    expect(names).toEqual(expect.arrayContaining(HEADERS_PAGES_SENT));
  });
});

describe('an unknown path', () => {
  it.each([
    ['/does-not-exist'],
    ['/salon/partie/42'],
    ['/does-not-exist?coup=e4#fin'],
    ['/robots.txt/'],
    ['/%2e%2e/wrangler.jsonc'],
    ['/_headers'],
  ])('%s answers 404 with the French page and the headers of every page', async (route) => {
    const response = await fetchWorker({ route });

    expect(response.status).toBe(404);
    expect(response.headers.get('Content-Type')).toBe('text/html; charset=utf-8');
    expect(await response.text()).toContain(NOT_FOUND_TITLE);
    expectEveryPageHeaders(response);
  });

  it('answers a page navigation the same way', async () => {
    const response = await fetchWorker({
      route: '/does-not-exist',
      headers: { 'Sec-Fetch-Mode': 'navigate', Accept: 'text/html' },
    });

    expect(response.status).toBe(404);
    expect(await response.text()).toContain(NOT_FOUND_TITLE);
    expectEveryPageHeaders(response);
  });

  it('answers HEAD with the 404 status and no body', async () => {
    const response = await fetchWorker({ route: '/does-not-exist', method: 'HEAD' });

    expect(response.status).toBe(404);
    expect(await response.text()).toBe('');
    expectEveryPageHeaders(response);
  });

  it.each(['POST', 'PUT', 'DELETE', 'OPTIONS'])(
    'refuses %s with 405, as Pages did',
    async (method) => {
      const response = await fetchWorker({ route: '/does-not-exist', method });

      expect(response.status).toBe(405);
      expect(await response.text()).toBe('');
      expectEveryPageHeaders(response);
    }
  );
});

describe('a public file', () => {
  it('is served with the headers of every page', async () => {
    const response = await fetchWorker({ route: '/robots.txt' });

    expect(response.status).toBe(200);
    expect(response.headers.get('Content-Type')).toBe('text/plain; charset=utf-8');
    expect(await response.text()).toContain('Sitemap: https://chess.issoufi.fr/sitemap.xml');
    expectEveryPageHeaders(response);
  });

  it('keeps its own path: /404.html redirects to /404, which shows the 404 page', async () => {
    const redirect = await fetchWorker({ route: '/404.html' });
    const page = await fetchWorker({ route: '/404' });

    expect(redirect.status).toBe(307);
    expect(redirect.headers.get('Location')).toBe('/404');
    expect(page.status).toBe(200);
    expect(await page.text()).toContain(NOT_FOUND_TITLE);
  });
});
