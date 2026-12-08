import { defineConfig, devices } from '@playwright/test';
import { PREVIEW_HOST } from './e2e/helpers/server/constants.js';
import { findFreePorts } from './e2e/helpers/server/utils.js';

// Playwright reloads this config in each worker: the main process picks the free ports once and
// the workers inherit them through the environment, so they all reach the same preview servers.
if (process.env.E2E_PORT === undefined || process.env.E2E_WEB_PORT === undefined) {
  const [port, webPort] = await findFreePorts(2);
  process.env.E2E_PORT = String(port);
  process.env.E2E_WEB_PORT = String(webPort);
}

const PORT = process.env.E2E_PORT;
const BASE_URL = `http://${PREVIEW_HOST}:${PORT}/`;
const WEB_PORT = process.env.E2E_WEB_PORT;
const WEB_BASE_URL = `http://${PREVIEW_HOST}:${WEB_PORT}/`;

/**
 * End-to-end tests of the built game in Chromium, Firefox and WebKit on desktop, and on a WebKit
 * and a Chromium touch phone: the suite builds the Worker of `apps/server` and the page it serves,
 * runs both in workerd with `vite preview` on a free port, with the headers of `_headers`, and
 * plays the game in a real browser, which computes the layout that happy-dom does not. The specs
 * of `e2e/web/` test the React app of the redesign, which its own preview server serves on another
 * free port, `E2E_WEB_PORT`.
 */
export default defineConfig({
  testDir: 'e2e',
  forbidOnly: Boolean(process.env.CI),
  // One line per test with its duration, also on CI, where the default `dot` reporter shows none.
  reporter: 'list',
  use: { baseURL: BASE_URL },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
    // The narrowest supported phone, with touch, so the specs play it with taps.
    { name: 'mobile-webkit', use: { ...devices['iPhone SE'] } },
    // An Android phone, whose browser runs Chromium, also played with taps.
    { name: 'mobile-chromium', use: { ...devices['Pixel 7'] } },
  ],
  webServer: [
    {
      command: [
        'pnpm --filter @chess/server build',
        `pnpm --filter @chess/server preview --host ${PREVIEW_HOST} --port ${PORT} --strictPort`,
      ].join(' && '),
      url: BASE_URL,
      reuseExistingServer: false,
    },
    {
      command: [
        'pnpm --filter @chess/web build',
        `pnpm --filter @chess/web preview --host ${PREVIEW_HOST} --port ${WEB_PORT} --strictPort`,
      ].join(' && '),
      url: WEB_BASE_URL,
      reuseExistingServer: false,
    },
  ],
});
