import { readFileSync } from 'node:fs';
// The Playwright `test` itself: these tests only send requests, so they need none of the page
// fixtures of `helpers/fixtures.js`.
import { expect, test } from '@playwright/test';
import {
  EVERY_PAGE_PATTERN,
  HASHED_ASSETS_PATTERN,
  HEADERS_FILE,
} from './helpers/server/constants.js';
import { findMissingHeaders, parseHeaderRules } from './helpers/server/utils.js';

/** The rules of `_headers`: the header lines of each URL pattern. */
const HEADER_RULES = parseHeaderRules(readFileSync(HEADERS_FILE, 'utf8'));

/** The header lines that `_headers` sets on every page. */
const EVERY_PAGE_LINES = HEADER_RULES.get(EVERY_PAGE_PATTERN);

/** The header lines that `_headers` sets on the hashed files of Vite. */
const HASHED_ASSET_LINES = HEADER_RULES.get(HASHED_ASSETS_PATTERN);

/** The title of the home page, which the uptime monitor and `live-check.yml` look for (#260). */
const HOME_TITLE = "<title>Jeu d'échecs</title>";

/** The title of the French page that answers an unknown path. */
const NOT_FOUND_TITLE = "<title>Page introuvable | Jeu d'échecs</title>";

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

/** The headers of a browser that opens a page, as a navigation sends them. */
const NAVIGATION_HEADERS = Object.freeze({
  Accept: 'text/html',
  'Sec-Fetch-Dest': 'document',
  'Sec-Fetch-Mode': 'navigate',
});

/** The files of `app/public` that the live check and the browsers ask for, with their type. */
const PUBLIC_FILES = Object.freeze([
  { route: '/og-image.jpg', type: 'image/jpeg' },
  { route: '/favicon.svg', type: 'image/svg+xml' },
  { route: '/favicon-32.png', type: 'image/png' },
  { route: '/apple-touch-icon.png', type: 'image/png' },
  { route: '/robots.txt', type: 'text/plain; charset=utf-8' },
  { route: '/sitemap.xml', type: 'application/xml' },
]);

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

test('the home page comes with its title and the headers of every page', async ({ request }) => {
  const response = await request.get('/');

  expect(response.status()).toBe(200);
  expect(response.headers()['content-type']).toBe('text/html; charset=utf-8');
  expect(await response.text()).toContain(HOME_TITLE);
  expect(findMissingLines({ response })).toEqual([]);
});

test('the home page keeps the headers that Pages sent by itself', async ({ request }) => {
  const response = await request.get('/');

  expect(response.headers()).toEqual(expect.objectContaining(HEADERS_PAGES_SENT));
});

test('the hashed script and stylesheet are cached for a year', async ({ request }) => {
  const home = await (await request.get('/')).text();
  const assetUrls = [...new Set(home.match(HASHED_ASSET_URL_PATTERN))];

  expect(assetUrls.filter((url) => url.endsWith('.js'))).toHaveLength(1);
  expect(assetUrls.filter((url) => url.endsWith('.css'))).toHaveLength(1);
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

test('an unknown path answers 404 with the French page', async ({ request }) => {
  const response = await request.get('/does-not-exist');

  expect(response.status()).toBe(404);
  expect(await response.text()).toContain(NOT_FOUND_TITLE);
  expect(findMissingLines({ response })).toEqual([]);
});

test('the navigation to an unknown path answers the same', async ({ request }) => {
  const response = await request.get('/salon/partie/42', { headers: NAVIGATION_HEADERS });

  expect(response.status()).toBe(404);
  expect(await response.text()).toContain(NOT_FOUND_TITLE);
  expect(findMissingLines({ response })).toEqual([]);
});

test('the rules of _headers are not served', async ({ request }) => {
  const response = await request.get('/_headers');

  expect(response.status()).toBe(404);
  expect(await response.text()).not.toContain('Content-Security-Policy');
});

test('/index.html redirects to the home page', async ({ request }) => {
  const response = await request.get('/index.html', { maxRedirects: 0 });

  expect(response.status()).toBeGreaterThanOrEqual(REDIRECT_STATUSES.first);
  expect(response.status()).toBeLessThanOrEqual(REDIRECT_STATUSES.last);
  expect(response.headers().location).toBe('/');
});
