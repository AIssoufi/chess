import { env, exports } from 'cloudflare:workers';
import { describe, expect, inject, it } from 'vitest';
import { ROUTE_PATHS } from '../../web/src/routes/constants.js';

/** Any host: the Worker answers every host the same way. */
const ORIGIN = 'https://chess.test';

/** The title of the page of the app, which the uptime monitor looks for (#260). */
const APP_TITLE = "<title>Jeu d'échecs</title>";

/** The element that the React app renders into, which only its page holds. */
const APP_ROOT_ELEMENT = '<div id="root"></div>';

/**
 * The headers that `_headers` sets on every page, each as its name and its value, which the
 * Vitest config reads from the file.
 *
 * @type {{ name: string, value: string }[]}
 */
const EVERY_PAGE_HEADERS = inject('everyPageHeaders');

/** The headers that Cloudflare Pages sent by itself, which `_headers` now sets for the Worker. */
const HEADERS_PAGES_SENT = Object.freeze(['X-Content-Type-Options', 'Referrer-Policy']);

/** The routes of the app that the Worker answers, the home aside, which a static asset serves. */
const ROUTES_BEHIND_THE_HOME = Object.values(ROUTE_PATHS).filter((route) => route !== '/');

/**
 * Asks the Worker itself, as a request that matched no static asset does in production, such as a
 * navigation to a route of the app or a `curl` of an unknown path.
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

/**
 * Checks that a response is the page of the React app, with the headers of every page.
 *
 * @param {Response} response The answer of the Worker.
 */
async function expectAppPage(response) {
  expect(response.headers.get('Content-Type')).toBe('text/html; charset=utf-8');
  const page = await response.text();
  expect(page).toContain(APP_TITLE);
  expect(page).toContain(APP_ROOT_ELEMENT);
  expectEveryPageHeaders(response);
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

describe('a route of the app', () => {
  it('leaves at least one route to the Worker', () => {
    expect(ROUTES_BEHIND_THE_HOME.length).toBeGreaterThan(0);
  });

  it.each(ROUTES_BEHIND_THE_HOME)('%s answers 200 with the page of the app', async (route) => {
    const response = await fetchWorker({ route });

    expect(response.status).toBe(200);
    await expectAppPage(response);
  });

  it.each([
    ['/'],
    ['/parametres/'],
    ['/Partie/Locale'],
    ['/p%61rametres'],
    ['/ordinateur?niveau=8#partie'],
  ])('%s answers 200 too, as React Router matches it', async (route) => {
    const response = await fetchWorker({ route });

    expect(response.status).toBe(200);
    await expectAppPage(response);
  });

  it('answers a page navigation the same way', async () => {
    const response = await fetchWorker({
      route: ROUTE_PATHS.localGame,
      headers: { 'Sec-Fetch-Mode': 'navigate', Accept: 'text/html' },
    });

    expect(response.status).toBe(200);
    await expectAppPage(response);
  });

  it('answers HEAD with the 200 status and no body', async () => {
    const response = await fetchWorker({ route: ROUTE_PATHS.settings, method: 'HEAD' });

    expect(response.status).toBe(200);
    expect(await response.text()).toBe('');
    expectEveryPageHeaders(response);
  });
});

describe('an unknown path', () => {
  it.each([
    ['/does-not-exist'],
    ['/salon'],
    ['/salon/partie/42'],
    ['/partie/locale/revoir'],
    ['/does-not-exist?coup=e4#fin'],
    ['/robots.txt/'],
    ['/%E9checs'],
    ['/%2e%2e/wrangler.jsonc'],
    ['/_headers'],
  ])('%s answers 404 with the page of the app, which shows « Page introuvable »', async (route) => {
    const response = await fetchWorker({ route });

    expect(response.status).toBe(404);
    await expectAppPage(response);
  });

  it('answers a page navigation the same way', async () => {
    const response = await fetchWorker({
      route: '/does-not-exist',
      headers: { 'Sec-Fetch-Mode': 'navigate', Accept: 'text/html' },
    });

    expect(response.status).toBe(404);
    await expectAppPage(response);
  });

  it('answers HEAD with the 404 status and no body', async () => {
    const response = await fetchWorker({ route: '/does-not-exist', method: 'HEAD' });

    expect(response.status).toBe(404);
    expect(await response.text()).toBe('');
    expectEveryPageHeaders(response);
  });
});

describe('a method that the static assets refuse', () => {
  it.each(['POST', 'PUT', 'DELETE', 'OPTIONS'])(
    'answers %s with 405 on any path, as Pages did',
    async (method) => {
      for (const route of [ROUTE_PATHS.localGame, '/does-not-exist']) {
        const response = await fetchWorker({ route, method });

        expect(response.status, route).toBe(405);
        expect(await response.text(), route).toBe('');
        expectEveryPageHeaders(response);
      }
    }
  );
});

describe('a public file', () => {
  it('is served by the static assets, before the Worker, with the headers of every page', async () => {
    const response = await env.ASSETS.fetch(`${ORIGIN}/robots.txt`);

    expect(response.status).toBe(200);
    expect(response.headers.get('Content-Type')).toBe('text/plain; charset=utf-8');
    expect(await response.text()).toContain('Sitemap: https://chess.issoufi.fr/sitemap.xml');
    expectEveryPageHeaders(response);
  });

  it('/index.html redirects to the home page, which the static assets serve', async () => {
    const response = await env.ASSETS.fetch(`${ORIGIN}/index.html`, { redirect: 'manual' });

    expect(response.status).toBe(307);
    expect(response.headers.get('Location')).toBe('/');
  });
});
