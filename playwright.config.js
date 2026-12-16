import { defineConfig, devices } from '@playwright/test';
import { PREVIEW_HOST } from './e2e/helpers/server/constants.js';
import { findFreePorts } from './e2e/helpers/server/utils.js';

// Playwright reloads this config in each worker: the main process picks the free port once and
// the workers inherit it through the environment, so they all reach the same preview server.
if (process.env.E2E_PORT === undefined) {
  const [port] = await findFreePorts(1);
  process.env.E2E_PORT = String(port);
}

const PORT = process.env.E2E_PORT;
const BASE_URL = `http://${PREVIEW_HOST}:${PORT}/`;

/** Whether the suite runs in the CI, where GitHub Actions sets `CI`. */
const IS_CI = Boolean(process.env.CI);

/**
 * The browsers that run at once outside the CI: the agents' sessions share a server of 4 threads.
 * The CI keeps the default of Playwright, one worker per two cores.
 */
const LOCAL_WORKERS = 1;

/**
 * End-to-end tests of the built site in Chromium, Firefox and WebKit on desktop, and on a WebKit
 * and a Chromium touch phone: the suite builds the Worker of `apps/server` and the React app it
 * serves, runs both in workerd with `vite preview` on a free port, with the headers of `_headers`,
 * and plays the game in a real browser, which computes the layout that happy-dom does not.
 */
export default defineConfig({
  testDir: 'e2e',
  forbidOnly: IS_CI,
  workers: IS_CI ? undefined : LOCAL_WORKERS,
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
  webServer: {
    command: [
      'pnpm --filter @chess/server build',
      `pnpm --filter @chess/server preview --host ${PREVIEW_HOST} --port ${PORT} --strictPort`,
    ].join(' && '),
    url: BASE_URL,
    reuseExistingServer: false,
  },
});
