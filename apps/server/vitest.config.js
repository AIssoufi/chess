import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { cloudflareTest } from '@cloudflare/vitest-plugin';
import { defineProject } from 'vitest/config';
import { EVERY_PAGE_PATTERN, HEADERS_FILE } from '../../e2e/helpers/server/constants.js';
import { parseHeaderRules, splitHeaderLine } from '../../e2e/helpers/server/utils.js';

/**
 * The public files of the page, `_headers` and the 404 page among them: the tests serve them as
 * the static assets, so they need no build. The browser tests check the built page.
 */
const ASSETS_DIRECTORY = fileURLToPath(new URL('../../app/public', import.meta.url));

/**
 * The headers that `_headers` sets on every page, each as its name and its value. They are read
 * here, in Node.js, and handed to the tests, which have no file system.
 */
const EVERY_PAGE_HEADERS = parseHeaderRules(readFileSync(HEADERS_FILE, 'utf8'))
  .get(EVERY_PAGE_PATTERN)
  .map(splitHeaderLine);

/**
 * The Vitest project of the Worker: its tests run in workerd, with the bindings of `wrangler.jsonc`
 * and the public files as the static assets. The root config runs it with the other projects and
 * measures its coverage, which V8 reads from workerd too.
 */
export default defineProject({
  plugins: [
    cloudflareTest({
      wrangler: { configPath: './wrangler.jsonc' },
      miniflare: { assets: { directory: ASSETS_DIRECTORY } },
    }),
  ],
  test: {
    name: 'server',
    include: ['test/**/*.test.js'],
    provide: { everyPageHeaders: EVERY_PAGE_HEADERS },
  },
});
