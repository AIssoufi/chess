import { readFileSync } from 'node:fs';
import { test as base, expect } from '@playwright/test';
import {
  CSP_HEADER_NAME,
  EVERY_PAGE_PATTERN,
  HEADERS_FILE,
  NOT_FOUND_STATUS,
} from './server/constants.js';
import {
  findHeaderValue,
  isApiPageError,
  isApiUrl,
  isNotFoundPageError,
  isRefusedApiError,
  parseHeaderRules,
} from './server/utils.js';

/** The Content Security Policy that `_headers` sets on every page of the site. */
const PAGE_POLICY = findHeaderValue({
  headers: parseHeaderRules(readFileSync(HEADERS_FILE, 'utf8')).get(EVERY_PAGE_PATTERN),
  name: CSP_HEADER_NAME,
});

if (PAGE_POLICY === null) {
  throw new Error(`No ${CSP_HEADER_NAME} for ${EVERY_PAGE_PATTERN} in ${HEADERS_FILE}`);
}

/** The name of the Content Security Policy header in the headers that Playwright reads. */
const CSP_HEADER_KEY = CSP_HEADER_NAME.toLowerCase();

/** The Playwright resource type of a page. */
const PAGE_RESOURCE_TYPE = 'document';

/**
 * Tells whether a response is that of a page, rather than of a script, a stylesheet or a picture.
 *
 * @param {import('@playwright/test').Response} response A response of the site.
 * @returns {boolean} Whether it answers the request of a page.
 */
function isPageResponse(response) {
  return response.request().resourceType() === PAGE_RESOURCE_TYPE;
}

/**
 * Tells whether a response is that of the API opened as a page, as a link of an e-mail is: JSON or
 * a redirect from the Worker, never a page of the app.
 *
 * @param {import('@playwright/test').Response} response A response of the site.
 * @returns {boolean} Whether it answers the request of a page under `/api/`.
 */
function isApiPageResponse(response) {
  return isPageResponse(response) && isApiUrl(response.url());
}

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
    const isPage = route.request().resourceType() === PAGE_RESOURCE_TYPE;
    if (!isPage) return route.continue();

    const response = await route.fetch();
    const headers = Object.fromEntries(
      Object.entries(response.headers()).filter(([name]) => name !== CSP_HEADER_KEY)
    );
    await route.fulfill({ response, headers });
  });
  return page;
}

/**
 * The Playwright `test`, with a page whose every document must come with the Content Security
 * Policy of `_headers`, which the Worker sends, and that fails its test on any uncaught error or
 * console error of the page, a violation of that policy included, but the 404 that the browser
 * logs for the page of an unknown path, which the Worker answers with that status on purpose. A
 * page that the service worker of the app serves from its cache keeps the headers it was precached
 * with. An answer of the API opened as a page, as a link of an e-mail is, is JSON or a redirect,
 * not a page of the app: neither check reads it. A test that has the API refuse a request names its
 * path in the option `refusedApiPaths`, since the browser logs that refusal too.
 */
export const test = base.extend({
  refusedApiPaths: [[], { option: true }],
  contentSecurityPolicy: [
    async ({ page }, use) => {
      const pagePolicies = [];
      page.on('response', (response) => {
        const isAppPage = isPageResponse(response) && !isApiPageResponse(response);
        if (isAppPage) pagePolicies.push(readPagePolicy(response));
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
    async ({ page, refusedApiPaths }, use) => {
      const errors = [];
      const consoleErrors = [];
      const notFoundPages = new Set();
      const apiPages = new Set();
      page.on('pageerror', (error) => errors.push(error.message));
      page.on('response', (response) => {
        const isNotFoundPage = isPageResponse(response) && response.status() === NOT_FOUND_STATUS;
        if (isNotFoundPage) notFoundPages.add(response.url());
        if (isApiPageResponse(response)) apiPages.add(response.url());
      });
      page.on('console', (message) => {
        if (message.type() !== 'error') return;
        consoleErrors.push({ text: message.text(), url: message.location().url });
      });
      await use(errors);

      // Filtered once the test is over: the browser may log the 404 of a page before Playwright
      // reports its response.
      const isExpectedError = ({ text, url }) =>
        isNotFoundPageError({ text, url, notFoundPages }) ||
        isApiPageError({ text, url, apiPages }) ||
        isRefusedApiError({ text, url, refusedPaths: refusedApiPaths });
      const unexpectedConsoleErrors = consoleErrors
        .filter((error) => !isExpectedError(error))
        .map(({ text }) => text);
      expect([...errors, ...unexpectedConsoleErrors]).toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
