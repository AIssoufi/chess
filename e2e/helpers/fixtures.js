import { readFileSync } from 'node:fs';
import { test as base, expect } from '@playwright/test';
import { CSP_HEADER_NAME, EVERY_PAGE_PATTERN, HEADERS_FILE } from './server/constants.js';
import { findHeaderValue, parseHeaderRules } from './server/utils.js';

/** The Content Security Policy that `_headers` sets on every page of the site. */
const PAGE_POLICY = findHeaderValue({
  headers: parseHeaderRules(readFileSync(HEADERS_FILE, 'utf8')).get(EVERY_PAGE_PATTERN),
  name: CSP_HEADER_NAME,
});

if (PAGE_POLICY === null) {
  throw new Error(`No ${CSP_HEADER_NAME} for ${EVERY_PAGE_PATTERN} in ${HEADERS_FILE}`);
}

/**
 * The style that lifts the blur of the photo behind the page. WebKit on the Linux CI image paints
 * without a GPU and takes 140 ms for a frame of it at 1280x800, against 25 ms without the blur,
 * which makes every test that moves the page several times slower.
 */
const NO_PHOTO_BLUR_STYLE = 'body::before { filter: none; }';

/**
 * Lifts the blur of the photo in the current document. The fixture runs it as an init script, so in
 * every document the page loads, before its own scripts. The sheet is built from a script, since
 * the Content Security Policy of the page refuses an inline style.
 *
 * @param {string} style The style that lifts the blur.
 */
function adoptPhotoBlurLift(style) {
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(style);
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
}

/** The name of the Content Security Policy header in the headers that Playwright reads. */
const CSP_HEADER_KEY = CSP_HEADER_NAME.toLowerCase();

/**
 * Reads the Content Security Policy that the server sent with a page.
 *
 * @param {import('@playwright/test').Response} response The response of a page.
 * @returns {Promise<{ url: string, policy: string | null }>} The URL of the page and its policy,
 *   `null` when the server sent none.
 */
async function readPagePolicy(response) {
  const headers = await response.allHeaders();
  return { url: response.url(), policy: headers[CSP_HEADER_KEY] ?? null };
}

/**
 * Opens a page of the context without the Content Security Policy that the server sends: WebKit
 * injects a stylesheet for each screenshot, and a canvas reads the screenshot from a `data:` URL,
 * which that policy both refuses.
 *
 * @param {import('@playwright/test').BrowserContext} context The context of the test.
 * @returns {Promise<import('@playwright/test').Page>} A page whose documents come without the
 *   policy.
 */
export async function openPageWithoutPolicy(context) {
  const page = await context.newPage();
  await page.route('**/*', async (route) => {
    const isPage = route.request().resourceType() === 'document';
    if (!isPage) return route.continue();

    const response = await route.fetch();
    const headers = Object.fromEntries(
      Object.entries(response.headers()).filter(([name]) => name !== CSP_HEADER_KEY)
    );
    await route.fulfill({ response, headers });
  });
  return page;
}

/** The folder of the site that serves the engine of the computer, whose script runs in a worker. */
const ENGINE_PATH = '/engine/';

/**
 * Tells whether a request loads a document that runs under its own Content Security Policy: a
 * page, or the script of the engine, which a worker runs under the policy of its own response.
 *
 * @param {import('@playwright/test').Request} request A request of the page.
 * @returns {boolean} Whether the policy of `_headers` must come with its response.
 */
function isPolicyHolder(request) {
  if (request.resourceType() === 'document') return true;
  const { pathname } = new URL(request.url());
  return pathname.startsWith(ENGINE_PATH) && pathname.endsWith('.js');
}

/**
 * Gives a page, and the worker of the engine, the Content Security Policy of `_headers`, which a
 * server that sends no header leaves out, and lets every other request through.
 *
 * @param {import('@playwright/test').Route} route A request of the page.
 * @returns {Promise<void>} Resolves once the request is answered.
 */
async function addPagePolicyTo(route) {
  if (!isPolicyHolder(route.request())) return route.continue();

  const response = await route.fetch();
  await route.fulfill({
    response,
    headers: { ...response.headers(), [CSP_HEADER_KEY]: PAGE_POLICY },
  });
}

/**
 * The Playwright `test`, with a page whose every document must come with the Content Security
 * Policy of `_headers`, which the Worker sends, that fails its test on any uncaught error or
 * console error of the game, a violation of that policy included, and that shows the photo without
 * its blur unless the test sets `keepPhotoBlur`. The specs of a server that sends no header, such
 * as the preview of `apps/web`, set `addPagePolicy`, which gives each page that policy.
 */
export const test = base.extend({
  // The tests that read the real background behind the texts, such as the contrast spec, keep the
  // blur with `test.use({ keepPhotoBlur: true })`.
  keepPhotoBlur: [false, { option: true }],
  photoBlurLift: [
    async ({ page, keepPhotoBlur }, use) => {
      const isBlurLifted = !keepPhotoBlur;
      if (isBlurLifted) await page.addInitScript(adoptPhotoBlurLift, NO_PHOTO_BLUR_STYLE);
      await use(isBlurLifted);
    },
    { auto: true },
  ],
  // The preview of `apps/web` sends no header until the Worker serves the app (#289), so its specs
  // add the policy of `_headers` to their pages with `test.use({ addPagePolicy: true })`.
  addPagePolicy: [false, { option: true }],
  pagePolicyAddition: [
    async ({ page, addPagePolicy }, use) => {
      if (addPagePolicy) await page.route('**/*', addPagePolicyTo);
      await use(addPagePolicy);
      // A test may end while the worker of the engine still loads its script, whose fetch then
      // fails with the page: that failure belongs to no test.
      if (addPagePolicy) await page.unrouteAll({ behavior: 'ignoreErrors' });
    },
    { auto: true },
  ],
  contentSecurityPolicy: [
    async ({ page }, use) => {
      const pagePolicies = [];
      page.on('response', (response) => {
        const isPage = response.request().resourceType() === 'document';
        if (isPage) pagePolicies.push(readPagePolicy(response));
      });
      await use(PAGE_POLICY);

      const pagesWithoutPolicy = (await Promise.all(pagePolicies)).filter(
        ({ policy }) => policy !== PAGE_POLICY
      );
      expect(pagesWithoutPolicy).toEqual([]);
    },
    { auto: true },
  ],
  pageErrors: [
    async ({ page }, use) => {
      const errors = [];
      page.on('pageerror', (error) => errors.push(error.message));
      page.on('console', (message) => {
        if (message.type() === 'error') errors.push(message.text());
      });
      await use(errors);
      expect(errors).toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
