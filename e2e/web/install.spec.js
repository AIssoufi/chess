import { MANIFEST_ICONS } from '../../apps/web/scripts/app-icons/constants.js';
import { THEME_TOGGLE_LABELS } from '../../apps/web/src/App/AppShell/AppHeader/ThemeToggle/constants.js';
import {
  THEME_ATTRIBUTE,
  THEME_COLOR_ATTRIBUTE,
  THEME_COLOR_SELECTOR,
  THEME_COLORS,
  THEMES,
} from '../../apps/web/src/design-system/theme/constants.js';
import { ROUTE_PATHS } from '../../apps/web/src/routes/constants.js';
import { press } from '../helpers/board/utils.js';
import { expect, test } from '../helpers/fixtures.js';
import { DEVICE_THEMES, WEB_BASE_URL } from '../helpers/web/constants.js';

/** The address of the web app manifest, which `vite-plugin-pwa` writes at the root of the build. */
const MANIFEST_PATH = '/manifest.webmanifest';

/** The icons that the head of the page links: the favicons and the iOS touch icon. */
const PAGE_ICONS = Object.freeze(['/favicon.svg', '/favicon-32.png', '/apple-touch-icon.png']);

/** The status of a response that holds the file asked for. */
const HTTP_OK = 200;

/** The `browserName` of Chromium, the only engine that gives the manifest as it reads it. */
const CHROMIUM = 'chromium';

/*
 * The installability criteria of Chromium (https://web.dev/articles/install-criteria): a secure
 * page, which `127.0.0.1` is, linking a manifest that gives a name, a start URL, a display among
 * `INSTALLABLE_DISPLAYS`, icons of `INSTALL_ICON_SIZES`, and no `prefer_related_applications`.
 * Chromium 159 no longer reports them through `Page.getInstallabilityErrors`, which answers no
 * error even for a page without a manifest, so the test checks them on the manifest that
 * `Page.getAppManifest` gives as Chromium parsed it.
 */

/** The values of `display` that Chromium installs as an app, as `Page.getAppManifest` writes them. */
const INSTALLABLE_DISPLAYS = Object.freeze([
  'kFullscreen',
  'kStandalone',
  'kMinimalUi',
  'kWindowControlsOverlay',
]);

/** The sizes of the icons that Chromium asks a manifest for. */
const INSTALL_ICON_SIZES = Object.freeze(['192x192', '512x512']);

/** How long the service worker may take to precache the app and control the page. */
const SERVICE_WORKER_TIMEOUT_MS = 30_000;

/** The number of `theme-color` elements of the page, one per appearance of the device. */
const THEME_COLOR_COUNT = 2;

/** The label of the theme tile that follows the device, on the settings screen. */
const SYSTEM_THEME_TILE = 'Système';

/** The label of the theme tile of each theme, on the settings screen. */
const THEME_TILES = Object.freeze({ [THEMES.dark]: 'Sombre', [THEMES.light]: 'Clair' });

test.use({ baseURL: WEB_BASE_URL });

/**
 * Expects every `theme-color` element of the page to hold the color of a theme.
 *
 * @param {object} params
 * @param {import('@playwright/test').Page} params.page The page.
 * @param {'dark' | 'light'} params.theme The theme.
 * @returns {Promise<void>} Resolves once both elements hold its color.
 */
async function expectThemeColor({ page, theme }) {
  const elements = page.locator(THEME_COLOR_SELECTOR);
  await expect(elements).toHaveCount(THEME_COLOR_COUNT);
  for (let index = 0; index < THEME_COLOR_COUNT; index += 1) {
    await expect(elements.nth(index)).toHaveAttribute(THEME_COLOR_ATTRIBUTE, THEME_COLORS[theme]);
  }
}

/**
 * Finds a tile of the theme, on the settings screen.
 *
 * @param {object} params
 * @param {import('@playwright/test').Page} params.page The page.
 * @param {string} params.name The name of the tile, such as `'Clair'`.
 * @returns {import('@playwright/test').Locator} The tile.
 */
function getThemeTile({ page, name }) {
  return page.getByRole('radiogroup', { name: 'Thème' }).getByRole('radio', { name });
}

/**
 * Reads the size of a picture once the page has loaded and decoded it.
 *
 * @param {object} params
 * @param {import('@playwright/test').Page} params.page The page.
 * @param {string} params.url The address of the picture.
 * @returns {Promise<string>} Its size, written as in a manifest, such as `192x192`.
 */
function readDecodedSize({ page, url }) {
  return page.evaluate(async (source) => {
    const image = new Image();
    image.src = source;
    await image.decode();
    return `${image.naturalWidth}x${image.naturalHeight}`;
  }, url);
}

test('meets the installability criteria of Chromium, on the manifest as it reads it', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== CHROMIUM, 'only Chromium gives the manifest as it reads it');
  await page.goto(ROUTE_PATHS.home);
  const session = await page.context().newCDPSession(page);

  const { url, errors, manifest } = await session.send('Page.getAppManifest');

  expect(url).toBe(new URL(MANIFEST_PATH, WEB_BASE_URL).href);
  expect(errors).toEqual([]);
  expect(manifest.name).toBe("Jeu d'échecs");
  expect(manifest.startUrl).toBe(WEB_BASE_URL);
  expect(INSTALLABLE_DISPLAYS).toContain(manifest.display);
  expect(manifest.preferRelatedApplications).toBe(false);
  expect(manifest.icons.map(({ sizes }) => sizes)).toEqual(
    expect.arrayContaining(INSTALL_ICON_SIZES)
  );
  for (const icon of manifest.icons) {
    expect(icon.type, icon.url).toBe('image/png');
    expect(await readDecodedSize({ page, url: icon.url }), icon.url).toBe(icon.sizes);
  }
  expect(await page.evaluate(() => window.isSecureContext)).toBe(true);
});

test('serves each icon that the page and the manifest link, as a picture', async ({ page }) => {
  await page.goto(ROUTE_PATHS.home);
  const pageIcons = await page
    .locator('link[rel="icon"], link[rel="apple-touch-icon"]')
    .evaluateAll((links) => links.map((link) => link.getAttribute('href')));
  const manifestResponse = await page.request.get(MANIFEST_PATH);
  expect(manifestResponse.ok()).toBe(true);
  const manifest = await manifestResponse.json();

  expect(pageIcons).toEqual(PAGE_ICONS);
  expect(manifest.icons).toEqual(MANIFEST_ICONS);
  const icons = [...pageIcons, ...manifest.icons.map(({ src }) => src)];
  for (const icon of icons) {
    const response = await page.request.get(icon);
    expect(response.ok(), icon).toBe(true);
    expect(response.headers()['content-type'], icon).toMatch(/^image\/(?:png|svg\+xml)/);
  }
});

test('keeps the manifest and the icons for offline, after one visit', async ({ page }) => {
  await page.goto(ROUTE_PATHS.home);
  await page.waitForFunction(() => navigator.serviceWorker?.controller != null, null, {
    timeout: SERVICE_WORKER_TIMEOUT_MS,
  });
  await page.context().setOffline(true);
  const paths = [MANIFEST_PATH, ...PAGE_ICONS, ...MANIFEST_ICONS.map(({ src }) => src)];

  const statuses = await page.evaluate(
    (urls) => Promise.all(urls.map(async (url) => (await fetch(url)).status)),
    paths
  );

  expect(statuses).toEqual(paths.map(() => HTTP_OK));
});

for (const { colorScheme, theme } of DEVICE_THEMES) {
  test.describe(`on a device of the ${colorScheme} appearance`, () => {
    test.use({ colorScheme });

    test(`gives the browser the color of the ${theme} theme, then of the one chosen`, async ({
      page,
    }) => {
      const otherTheme = theme === THEMES.dark ? THEMES.light : THEMES.dark;
      await page.goto(ROUTE_PATHS.home);
      await expect(page.locator('html')).toHaveAttribute(THEME_ATTRIBUTE, theme);
      await expectThemeColor({ page, theme });

      await press(page.getByRole('button', { name: THEME_TOGGLE_LABELS[theme] }));
      await expectThemeColor({ page, theme: otherTheme });

      await page.reload();
      await expect(page.locator('html')).toHaveAttribute(THEME_ATTRIBUTE, otherTheme);
      await expectThemeColor({ page, theme: otherTheme });
    });
  });
}

test.describe('from the settings', () => {
  test.use({ colorScheme: 'dark' });

  test('follows the theme of each tile, then the device again under « Système »', async ({
    page,
  }) => {
    await page.goto(ROUTE_PATHS.settings);
    await expectThemeColor({ page, theme: THEMES.dark });

    await press(getThemeTile({ page, name: THEME_TILES.light }));
    await expectThemeColor({ page, theme: THEMES.light });

    await press(getThemeTile({ page, name: THEME_TILES.dark }));
    await expectThemeColor({ page, theme: THEMES.dark });

    await press(getThemeTile({ page, name: SYSTEM_THEME_TILE }));
    await page.emulateMedia({ colorScheme: 'light' });
    await expectThemeColor({ page, theme: THEMES.light });
  });
});
