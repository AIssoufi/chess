import { readFileSync } from 'node:fs';
// The Playwright `test` itself: these tests only send requests, so they need none of the page
// fixtures of `helpers/fixtures.js`.
import { expect, test } from '@playwright/test';
import { ROUTE_PATHS } from '../apps/web/src/routes/constants.js';
import { SERVICE_WORKER_URL } from '../apps/web/src/service-worker/constants.js';
import {
  EVERY_PAGE_PATTERN,
  HASHED_ASSETS_PATTERN,
  HEADERS_FILE,
  NOT_FOUND_STATUS,
} from './helpers/server/constants.js';
import { findMissingHeaders, parseHeaderRules } from './helpers/server/utils.js';

/** The rules of `_headers`: the header lines of each URL pattern. */
const HEADER_RULES = parseHeaderRules(readFileSync(HEADERS_FILE, 'utf8'));

/** The header lines that `_headers` sets on every page. */
const EVERY_PAGE_LINES = HEADER_RULES.get(EVERY_PAGE_PATTERN);

/** The header lines that `_headers` sets on the hashed files of Vite. */
const HASHED_ASSET_LINES = HEADER_RULES.get(HASHED_ASSETS_PATTERN);

/** The title of the page of the app, which the uptime monitor and `live-check.yml` look for (#260). */
const HOME_TITLE = "<title>Jeu d'échecs</title>";

/** The element that the React app renders into, which only its page holds. */
const APP_ROOT_ELEMENT = '<div id="root"></div>';

/**
 * The headers that Cloudflare Pages sent by itself and the Worker does not, which `_headers` sets
 * instead: `live-check.yml` checks the first one.
 */
const HEADERS_PAGES_SENT = Object.freeze({
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
});

/** The URLs of the hashed script and stylesheet that the home page links. */
const HASHED_ASSET_URL_PATTERN = /\/assets\/[\w-]+\.(?:js|css)/g;

/**
 * The script and the stylesheet that the home page links, as `live-check.yml` finds them: named
 * `index-<hash>` by Vite.
 */
const LIVE_CHECK_ASSET_PATTERNS = Object.freeze([
  /\/assets\/index-[\w-]+\.js/,
  /\/assets\/index-[\w-]+\.css/,
]);

/** The headers of a browser that opens a page, as a navigation sends them. */
const NAVIGATION_HEADERS = Object.freeze({
  Accept: 'text/html',
  'Sec-Fetch-Dest': 'document',
  'Sec-Fetch-Mode': 'navigate',
});

/**
 * The files of `apps/web/public` and of the build that the live check, the browsers and the robots
 * ask for, with their type.
 */
const PUBLIC_FILES = Object.freeze([
  { route: '/og-image.jpg', type: 'image/jpeg' },
  { route: '/favicon.svg', type: 'image/svg+xml' },
  { route: '/favicon-32.png', type: 'image/png' },
  { route: '/apple-touch-icon.png', type: 'image/png' },
  { route: '/robots.txt', type: 'text/plain; charset=utf-8' },
  { route: '/sitemap.xml', type: 'application/xml' },
  { route: '/manifest.webmanifest', type: 'application/manifest+json' },
  { route: SERVICE_WORKER_URL, type: 'text/javascript; charset=utf-8' },
]);

/**
 * The paths that the app does not know, whose page shows « Page introuvable »: a screen of a later
 * phase, a path below a route, and a file that the site does not hold.
 */
const UNKNOWN_PATHS = Object.freeze(['/does-not-exist', '/salon/partie/42', '/partie/locale/x']);

/**
 * What the `Cache-Control` of the page and of the service worker holds, so that a browser asks the
 * site again on each load, and never keeps a page or a worker of an older version (#389).
 */
const REVALIDATED_CACHE_PATTERN = /\bmax-age=0\b.*\bmust-revalidate\b/;

/** The lowest and highest HTTP status of a redirect. */
const REDIRECT_STATUSES = Object.freeze({ first: 300, last: 399 });

test.skip(
  ({ browserName, isMobile }) => browserName !== 'chromium' || isMobile,
  'the headers do not depend on the browser, so the desktop Chromium project checks them alone'
);

/**
 * Lists the header lines of `_headers` that a response does not carry with their value.
 *
 * @param {object} params
 * @param {import('@playwright/test').APIResponse} params.response The answer of the Worker.
 * @param {string[]} [params.lines] The header lines it must carry, those of every page by default.
 * @returns {string[]} The lines it misses; none when it carries them all.
 */
function findMissingLines({ response, lines = EVERY_PAGE_LINES }) {
  return findMissingHeaders({ headers: response.headers(), lines });
}

/**
 * Checks that a response is the page of the React app, with the headers of every page.
 *
 * @param {import('@playwright/test').APIResponse} response The answer of the Worker.
 */
async function expectAppPage(response) {
  expect(response.headers()['content-type']).toBe('text/html; charset=utf-8');
  const page = await response.text();
  expect(page).toContain(HOME_TITLE);
  expect(page).toContain(APP_ROOT_ELEMENT);
  expect(findMissingLines({ response })).toEqual([]);
}

test('the home page comes with its title and the headers of every page', async ({ request }) => {
  const response = await request.get(ROUTE_PATHS.home);

  expect(response.status()).toBe(200);
  await expectAppPage(response);
});

test('the home page keeps the headers that Pages sent by itself', async ({ request }) => {
  const response = await request.get(ROUTE_PATHS.home);

  expect(response.headers()).toEqual(expect.objectContaining(HEADERS_PAGES_SENT));
});

for (const route of Object.values(ROUTE_PATHS)) {
  test(`a direct load of ${route} answers 200 with the page of the app`, async ({ request }) => {
    const response = await request.get(route, { headers: NAVIGATION_HEADERS });

    expect(response.status()).toBe(200);
    await expectAppPage(response);
  });
}

for (const route of UNKNOWN_PATHS) {
  test(`${route} answers 404 with the page of the app`, async ({ request }) => {
    const response = await request.get(route);

    expect(response.status()).toBe(NOT_FOUND_STATUS);
    await expectAppPage(response);
  });
}

test('the navigation to an unknown path answers the same', async ({ request }) => {
  const response = await request.get(UNKNOWN_PATHS[0], { headers: NAVIGATION_HEADERS });

  expect(response.status()).toBe(NOT_FOUND_STATUS);
  await expectAppPage(response);
});

test('the page and the service worker are asked again on each load', async ({ request }) => {
  for (const route of [ROUTE_PATHS.home, ROUTE_PATHS.localGame, SERVICE_WORKER_URL]) {
    const cacheControl = (await request.get(route)).headers()['cache-control'];

    expect(cacheControl, route).toMatch(REVALIDATED_CACHE_PATTERN);
  }
});

test('the hashed script and stylesheet are cached for a year', async ({ request }) => {
  const home = await (await request.get(ROUTE_PATHS.home)).text();
  const assetUrls = [...new Set(home.match(HASHED_ASSET_URL_PATTERN))];

  expect(assetUrls.filter((url) => url.endsWith('.js'))).toHaveLength(1);
  expect(assetUrls.filter((url) => url.endsWith('.css'))).toHaveLength(1);
  for (const pattern of LIVE_CHECK_ASSET_PATTERNS) {
    expect(
      assetUrls.some((url) => pattern.test(url)),
      String(pattern)
    ).toBe(true);
  }
  for (const url of assetUrls) {
    const response = await request.get(url);

    expect(response.status(), url).toBe(200);
    expect(findMissingLines({ response, lines: HASHED_ASSET_LINES }), url).toEqual([]);
    expect(findMissingLines({ response }), url).toEqual([]);
  }
});

for (const { route, type } of PUBLIC_FILES) {
  test(`${route} is served as ${type} with the headers of every page`, async ({ request }) => {
    const response = await request.get(route);

    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toBe(type);
    expect(findMissingLines({ response })).toEqual([]);
  });
}

test('the rules of _headers are not served', async ({ request }) => {
  const response = await request.get('/_headers');

  expect(response.status()).toBe(NOT_FOUND_STATUS);
  expect(await response.text()).not.toContain('Content-Security-Policy');
});

test('/index.html redirects to the home page', async ({ request }) => {
  const response = await request.get('/index.html', { maxRedirects: 0 });

  expect(response.status()).toBeGreaterThanOrEqual(REDIRECT_STATUSES.first);
  expect(response.status()).toBeLessThanOrEqual(REDIRECT_STATUSES.last);
  expect(response.headers().location).toBe(ROUTE_PATHS.home);
});
