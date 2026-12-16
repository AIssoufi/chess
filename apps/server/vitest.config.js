import { copyFileSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cloudflareTest, readD1Migrations } from '@cloudflare/vitest-plugin';
import { defineProject } from 'vitest/config';
import { EVERY_PAGE_PATTERN, HEADERS_FILE } from '../../e2e/helpers/server/constants.js';
import { parseHeaderRules, splitHeaderLine } from '../../e2e/helpers/server/utils.js';
import { getMaxWorkers } from '../../vitest.workers.js';

/** The folder of the React app, whose page and public files the Worker serves. */
const APP_DIRECTORY = fileURLToPath(new URL('../web/', import.meta.url));

/**
 * The files of the site that the tests serve as the static assets, each as its path in the app and
 * its path in the site: the page of the app, as it is before a build, and the public files that a
 * build copies beside it, `_headers` among them. The browser tests check the built site.
 */
const SITE_FILES = Object.freeze([
  Object.freeze({ from: 'index.html', to: 'index.html' }),
  Object.freeze({ from: 'public/_headers', to: '_headers' }),
  Object.freeze({ from: 'public/robots.txt', to: 'robots.txt' }),
  Object.freeze({ from: 'public/sitemap.xml', to: 'sitemap.xml' }),
]);

/**
 * The folder where the site files are copied for the tests, so that they need no build. It sits in
 * the cache of `node_modules`, which Git ignores, and is written again on each run.
 */
const ASSETS_DIRECTORY = fileURLToPath(new URL('node_modules/.cache/site/', import.meta.url));

/**
 * The migrations of the database of the accounts, which `test/setup.js` applies to the local D1 of
 * each test file, as `deploy:production` applies them to the database of the site.
 */
const MIGRATIONS = await readD1Migrations(fileURLToPath(new URL('migrations', import.meta.url)));

/**
 * The secrets of the Worker in the tests, which stand for those of `wrangler secret put`: the
 * accounts need them, and the tests answer the requests to Resend themselves.
 */
const TEST_SECRETS = Object.freeze({
  BETTER_AUTH_SECRET: 'a-secret-of-the-tests-long-enough-for-better-auth',
  RESEND_API_KEY: 're_test_key',
});

rmSync(ASSETS_DIRECTORY, { recursive: true, force: true });
mkdirSync(ASSETS_DIRECTORY, { recursive: true });
for (const { from, to } of SITE_FILES) {
  copyFileSync(join(APP_DIRECTORY, from), join(ASSETS_DIRECTORY, to));
}

/**
 * The headers that `_headers` sets on every page, each as its name and its value. They are read
 * here, in Node.js, and handed to the tests, which have no file system.
 */
const EVERY_PAGE_HEADERS = parseHeaderRules(readFileSync(HEADERS_FILE, 'utf8'))
  .get(EVERY_PAGE_PATTERN)
  .map(splitHeaderLine);

/**
 * The Vitest project of the Worker: its tests run in workerd, with the bindings of `wrangler.jsonc`,
 * a local D1 with the migrations, the secrets of `TEST_SECRETS`, and the files of `SITE_FILES` as
 * the static assets. The root config runs it with the other projects and measures its coverage,
 * which V8 reads from workerd too. Each worker starts a workerd of its own, so that outside the CI
 * two of them at most run at once (`vitest.workers.js`).
 */
export default defineProject({
  plugins: [
    cloudflareTest({
      wrangler: { configPath: './wrangler.jsonc' },
      miniflare: {
        assets: { directory: ASSETS_DIRECTORY },
        bindings: { ...TEST_SECRETS, TEST_MIGRATIONS: MIGRATIONS },
      },
    }),
  ],
  test: {
    name: 'server',
    include: ['test/**/*.test.js'],
    setupFiles: ['./test/setup.js'],
    provide: { everyPageHeaders: EVERY_PAGE_HEADERS },
    maxWorkers: getMaxWorkers(process.env),
  },
});
