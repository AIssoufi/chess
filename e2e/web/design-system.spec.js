import {
  THEME_ATTRIBUTE,
  THEME_STORAGE_KEY,
  THEMES,
} from '../../apps/web/src/design-system/theme/constants.js';
import { ROUTE_PATHS } from '../../apps/web/src/routes/constants.js';
import { AA_TEXT_CONTRAST_RATIO } from '../helpers/contrast/constants.js';
import { getWorstContrast } from '../helpers/contrast/utils.js';
import { expect, test } from '../helpers/fixtures.js';
import {
  ASSETS_PATH,
  CONTRAST_EXEMPT_SELECTOR,
  DEFAULT_LINE_HEIGHT,
  DEVICE_THEMES,
  FONT_RESOURCE_TYPE,
  PIECES_FONT_PROPERTY,
  UNKNOWN_PATH_SAMPLE,
  WEB_BASE_URL,
} from '../helpers/web/constants.js';
import { isSameOrigin, readFirstFamily } from '../helpers/web/utils.js';

/** Every screen of the app: each route of phase 2, and the not-found screen. */
const SCREEN_PATHS = Object.freeze([...Object.values(ROUTE_PATHS), UNKNOWN_PATH_SAMPLE]);

/** A value that the theme key may hold without being a theme. */
const FOREIGN_THEME_VALUE = 'sepia';

/** Custom properties that differ between the two themes, which tell which one an element has. */
const THEME_PROBE_PROPERTIES = Object.freeze(['--ground', '--surface-1', '--ink', '--brass-ink']);

// The preview of apps/web sends no header, so the pages get the policy of _headers from the test.
test.use({ baseURL: WEB_BASE_URL, addPagePolicy: true });

/**
 * Keeps a value under the theme key of `localStorage` before the page loads, as a former visit
 * would have.
 *
 * @param {object} params
 * @param {import('@playwright/test').Page} params.page The page, before its first navigation.
 * @param {string} params.value The value to keep.
 * @returns {Promise<void>}
 */
function keepThemeValue({ page, value }) {
  return page.addInitScript(
    ({ key, kept }) => {
      localStorage.setItem(key, kept);
    },
    { key: THEME_STORAGE_KEY, kept: value }
  );
}

/**
 * Reads what the root element paints with: its color scheme and the custom properties of
 * `THEME_PROBE_PROPERTIES`.
 *
 * @param {import('@playwright/test').Page} page The page.
 * @returns {Promise<string[]>} The values, the color scheme first.
 */
function readRootThemeValues(page) {
  return page.evaluate((names) => {
    const style = getComputedStyle(document.documentElement);
    return [style.colorScheme, ...names.map((name) => style.getPropertyValue(name).trim())];
  }, THEME_PROBE_PROPERTIES);
}

/**
 * Reads what an element of a theme paints with, as `readRootThemeValues` does, from a probe that
 * sets `data-theme` on itself.
 *
 * @param {object} params
 * @param {import('@playwright/test').Page} params.page The page.
 * @param {string} params.shownTheme The theme of the probe.
 * @returns {Promise<string[]>} The values, the color scheme first.
 */
function readThemeValues({ page, shownTheme }) {
  return page.evaluate(
    ({ names, attribute, theme }) => {
      const probe = document.createElement('div');
      probe.setAttribute(attribute, theme);
      document.body.append(probe);
      const style = getComputedStyle(probe);
      const values = [
        style.colorScheme,
        ...names.map((name) => style.getPropertyValue(name).trim()),
      ];
      probe.remove();
      return values;
    },
    { names: THEME_PROBE_PROPERTIES, attribute: THEME_ATTRIBUTE, theme: shownTheme }
  );
}

/**
 * Reads every visible text of the page, with what its legibility and its layout depend on: its
 * color, the background colors of the boxes around it, from `<html>` inward, its line height and
 * its font family, and whether it sits in an element of `CONTRAST_EXEMPT_SELECTOR`.
 *
 * @param {import('@playwright/test').Page} page The page.
 * @returns {Promise<{ text: string, color: string, layers: string[], lineHeight: string,
 *   fontFamily: string, isContrastExempt: boolean }[]>} The texts, in document order.
 */
function readPageTexts(page) {
  return page.evaluate((exemptSelector) => {
    const texts = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
      const element = node.parentElement;
      const range = document.createRange();
      range.selectNodeContents(node);
      const isBlank = node.textContent.trim() === '';
      const isHidden = range.getClientRects().length === 0;
      if (isBlank || isHidden) continue;

      const layers = [];
      for (let box = element; box !== null; box = box.parentElement) {
        layers.unshift(getComputedStyle(box).backgroundColor);
      }
      const { color, lineHeight, fontFamily } = getComputedStyle(element);
      const isContrastExempt = element.closest(exemptSelector) !== null;
      const text = node.textContent.trim();
      texts.push({ text, color, layers, lineHeight, fontFamily, isContrastExempt });
    }
    return texts;
  }, CONTRAST_EXEMPT_SELECTOR);
}

/**
 * Reads the first family of the font of the chess pieces, which no text has to load.
 *
 * @param {import('@playwright/test').Page} page The page.
 * @returns {Promise<string>} The family, such as `'Segoe UI Symbol'`, or an empty string when the
 *   page sets none.
 */
async function readPiecesFamily(page) {
  const fontFamily = await page.evaluate(
    (name) => getComputedStyle(document.documentElement).getPropertyValue(name),
    PIECES_FONT_PROPERTY
  );
  return readFirstFamily(fontFamily);
}

/**
 * Reads the families of the fonts that the page loaded, once every font it already asked for is
 * in: a font that no text has used yet is not asked for.
 *
 * @param {import('@playwright/test').Page} page The page.
 * @returns {Promise<string[]>} The family of each loaded font face, as its `FontFace` gives it.
 */
function readLoadedFamilies(page) {
  return page.evaluate(async () => {
    await document.fonts.ready;
    return [...document.fonts]
      .filter(({ status }) => status === 'loaded')
      .map(({ family }) => family);
  });
}

/**
 * Checks that every text reaches the WCAG AA contrast on its background, except those that WCAG
 * leaves out: the texts of a disabled control or of a picture.
 *
 * @param {object} params
 * @param {{ text: string, color: string, layers: string[], isContrastExempt: boolean }[]}
 *   params.texts The texts of the page.
 * @param {string} params.state What the page shows, for the message of a failure.
 */
function expectReadableTexts({ texts, state }) {
  const checkedTexts = texts.filter(({ isContrastExempt }) => !isContrastExempt);
  expect(checkedTexts.length, state).toBeGreaterThan(0);
  for (const { text, color, layers } of checkedTexts) {
    expect(getWorstContrast({ text: color, layers }), `${text} (${state})`).toBeGreaterThanOrEqual(
      AA_TEXT_CONTRAST_RATIO
    );
  }
}

for (const { colorScheme, theme } of DEVICE_THEMES) {
  test.describe(`on a device of the ${colorScheme} appearance`, () => {
    test.use({ colorScheme });

    test(`shows the ${theme} theme on the first visit, and keeps no choice`, async ({ page }) => {
      await page.goto(ROUTE_PATHS.home);

      await expect(page.locator('html')).toHaveAttribute(THEME_ATTRIBUTE, theme);
      expect(await page.evaluate((key) => localStorage.getItem(key), THEME_STORAGE_KEY)).toBeNull();
    });

    test('shows the theme that the player chose, over the device', async ({ page }) => {
      const chosenTheme = theme === THEMES.dark ? THEMES.light : THEMES.dark;
      await keepThemeValue({ page, value: chosenTheme });

      await page.goto(ROUTE_PATHS.home);

      await expect(page.locator('html')).toHaveAttribute(THEME_ATTRIBUTE, chosenTheme);
    });

    test('follows the device when the kept value is not a theme', async ({ page }) => {
      await keepThemeValue({ page, value: FOREIGN_THEME_VALUE });

      await page.goto(ROUTE_PATHS.home);

      await expect(page.locator('html')).toHaveAttribute(THEME_ATTRIBUTE, theme);
    });

    test.describe('before the script of the app runs', () => {
      // Without its script, the page stays as the stylesheet paints it before the app sets
      // data-theme: what a slow network shows first.
      test.use({ javaScriptEnabled: false });

      test(`paints the ${theme} theme`, async ({ page }) => {
        await page.goto(ROUTE_PATHS.home);

        expect(await page.locator('html').getAttribute(THEME_ATTRIBUTE)).toBeNull();
        expect(await readRootThemeValues(page)).toEqual(
          await readThemeValues({ page, shownTheme: theme })
        );
      });
    });
  });
}

for (const theme of Object.values(THEMES)) {
  test.describe(`in the ${theme} theme`, () => {
    test.use({ colorScheme: theme });

    for (const path of SCREEN_PATHS) {
      test(`keeps every text of ${path} at WCAG AA, with a line height of the tokens`, async ({
        page,
      }) => {
        await page.goto(path);
        await expect(page.locator('html')).toHaveAttribute(THEME_ATTRIBUTE, theme);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

        const texts = await readPageTexts(page);
        expectReadableTexts({ texts, state: `${path} at rest` });
        for (const { text, lineHeight } of texts) {
          expect(lineHeight, text).not.toBe(DEFAULT_LINE_HEIGHT);
        }

        for (const link of await page.getByRole('link').all()) {
          await link.hover();
          const state = `${path}, ${await link.innerText()} hovered`;
          expectReadableTexts({ texts: await readPageTexts(page), state });
        }
      });

      test(`draws every text of ${path} in a font of the site`, async ({ page }) => {
        const fontUrls = [];
        const requestUrls = [];
        page.on('request', (request) => requestUrls.push(request.url()));
        page.on('requestfinished', (request) => {
          if (request.resourceType() === FONT_RESOURCE_TYPE) fontUrls.push(request.url());
        });

        await page.goto(path);
        // The load event can come before React renders the screen, while no font is asked for
        // yet, so the fonts are read once the screen is there, until each one is in.
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        // The pieces take a font of the system, as the Board component wants: none to load.
        const piecesFamily = await readPiecesFamily(page);
        const askedFamilies = [
          ...new Set(
            (await readPageTexts(page)).map(({ fontFamily }) => readFirstFamily(fontFamily))
          ),
        ].filter((family) => family !== piecesFamily);

        await expect
          .poll(async () => (await readLoadedFamilies(page)).map(readFirstFamily), {
            message: `the fonts of ${askedFamilies.join(', ')}`,
          })
          .toEqual(expect.arrayContaining(askedFamilies));
        await expect.poll(() => fontUrls.length).toBeGreaterThan(0);
        for (const url of fontUrls)
          expect(new URL(url).pathname.startsWith(ASSETS_PATH), url).toBe(true);
        for (const url of requestUrls) {
          expect(isSameOrigin({ url, siteUrl: WEB_BASE_URL }), url).toBe(true);
        }
      });
    }
  });
}
