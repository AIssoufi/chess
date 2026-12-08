import {
  THEME_ATTRIBUTE,
  THEME_STORAGE_KEY,
  THEMES,
} from '../../apps/web/src/design-system/theme/constants.js';
import { ROUTE_PATHS } from '../../apps/web/src/routes/constants.js';
import {
  AA_NON_TEXT_CONTRAST_RATIO,
  AA_TEXT_CONTRAST_RATIO,
} from '../helpers/contrast/constants.js';
import { getWorstContrast } from '../helpers/contrast/utils.js';
import { expect, test } from '../helpers/fixtures.js';
import {
  ASSETS_PATH,
  CONTRAST_CHECKED_SELECTOR,
  CONTRAST_EXEMPT_SELECTOR,
  DEFAULT_LINE_HEIGHT,
  DEVICE_THEMES,
  FOCUS_RING,
  FONT_RESOURCE_TYPE,
  PIECE_CODE_POINTS,
  PIECES_FONT,
  UNKNOWN_PATH_SAMPLE,
  WEB_BASE_URL,
} from '../helpers/web/constants.js';
import {
  getNextElementKey,
  isSameOrigin,
  readFirstFamily,
  readFocusedElement,
} from '../helpers/web/utils.js';

/**
 * The selectors of the contrast check: the elements whose texts it leaves out, and the texts it
 * reads all the same.
 */
const CONTRAST_SELECTORS = Object.freeze({
  exemptSelector: CONTRAST_EXEMPT_SELECTOR,
  checkedSelector: CONTRAST_CHECKED_SELECTOR,
});

/** Every screen of the app: each route of phase 2, and the not-found screen. */
const SCREEN_PATHS = Object.freeze([...Object.values(ROUTE_PATHS), UNKNOWN_PATH_SAMPLE]);

/** A value that the theme key may hold without being a theme. */
const FOREIGN_THEME_VALUE = 'sepia';

/** Custom properties that differ between the two themes, which tell which one an element has. */
const THEME_PROBE_PROPERTIES = Object.freeze(['--ground', '--surface-1', '--ink', '--brass-ink']);

/**
 * The tiles of the Choice group that the tests lay out, two time controls of its card: the second
 * one on, in brass.
 */
const CHOICE_TILES = Object.freeze([
  { main: '1+0', sub: 'Bullet', isChecked: false },
  { main: '3+2', sub: 'Blitz', isChecked: true },
]);

/** The name of the Choice group, as the mockup names its time controls. */
const CHOICE_GROUP_NAME = 'Cadence';

/** The type of a Choice tile and of its second line: the `caption` style (#304). */
const CHOICE_TYPE = Object.freeze({ font: 'var(--type-caption)' });

/** The type of the main line of a Choice tile: the `mono` style at 18 px in 600 (#288). */
const CHOICE_MAIN_TYPE = Object.freeze({
  font: 'var(--type-mono)',
  fontSize: '18px',
  fontWeight: '600',
});

/** The screens that show a board, which preload the font of the pieces (#326). */
const BOARD_SCREEN_PATHS = Object.freeze([ROUTE_PATHS.home, ROUTE_PATHS.localGame]);

/** The screens that draw chess pieces: those with a board, and the not-found screen's knight. */
const PIECE_SCREEN_PATHS = Object.freeze([...BOARD_SCREEN_PATHS, UNKNOWN_PATH_SAMPLE]);

/** The preload of the font of the pieces, as React writes it: a WOFF2 font asked for with CORS. */
const PIECES_FONT_PRELOAD = Object.freeze({
  pathname: expect.stringMatching(PIECES_FONT.pathPattern),
  crossOrigin: '',
  type: 'font/woff2',
});

/** The font that draws a piece, as the DevTools protocol of Chromium names it. */
const PIECES_PLATFORM_FONT = Object.freeze({ familyName: PIECES_FONT.family, isCustomFont: true });

/** The attribute that marks each element holding a chess piece, for the DevTools protocol. */
const PIECE_MARK_ATTRIBUTE = 'data-piece-probe';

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
 * its font family, and whether the contrast check leaves it out: it sits in an element of
 * `CONTRAST_EXEMPT_SELECTOR`, unless it matches `CONTRAST_CHECKED_SELECTOR`.
 *
 * @param {import('@playwright/test').Page} page The page.
 * @returns {Promise<{ text: string, color: string, layers: string[], lineHeight: string,
 *   fontFamily: string, isContrastExempt: boolean }[]>} The texts, in document order.
 */
function readPageTexts(page) {
  return page.evaluate(({ exemptSelector, checkedSelector }) => {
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
      const isReadByPlayers = element.matches(checkedSelector);
      const isContrastExempt = !isReadByPlayers && element.closest(exemptSelector) !== null;
      const text = node.textContent.trim();
      texts.push({ text, color, layers, lineHeight, fontFamily, isContrastExempt });
    }
    return texts;
  }, CONTRAST_SELECTORS);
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
 * Reads the fonts that the page preloads, from the `<link rel="preload" as="font">` of its head.
 *
 * @param {import('@playwright/test').Page} page The page.
 * @returns {Promise<{ pathname: string, crossOrigin: string | null, type: string }[]>} Each
 *   preload, the path of its font, its `crossorigin` attribute and its type, in document order.
 */
function readFontPreloads(page) {
  return page.evaluate(() =>
    [...document.head.querySelectorAll('link[rel="preload"][as="font"]')].map((link) => ({
      pathname: new URL(link.href).pathname,
      crossOrigin: link.getAttribute('crossorigin'),
      type: link.type,
    }))
  );
}

/**
 * Marks with `PIECE_MARK_ATTRIBUTE` the parent element of each text that holds a chess piece.
 *
 * @param {import('@playwright/test').Page} page The page.
 * @returns {Promise<number>} The number of texts that hold a piece.
 */
function markPieces(page) {
  return page.evaluate(
    ({ attribute, first, last }) => {
      const isPiece = (character) => {
        const codePoint = character.codePointAt(0);
        return codePoint >= first && codePoint <= last;
      };
      let count = 0;
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
        const holdsPiece = [...node.textContent].some(isPiece);
        if (!holdsPiece) continue;
        node.parentElement.setAttribute(attribute, '');
        count += 1;
      }
      return count;
    },
    { attribute: PIECE_MARK_ATTRIBUTE, ...PIECE_CODE_POINTS }
  );
}

/**
 * Reads, with the DevTools protocol of Chromium, the fonts that drew the texts of the elements
 * that `markPieces` marked: the browser's own answer, which no style of the page can fake.
 *
 * @param {import('@playwright/test').Page} page The page, in Chromium.
 * @returns {Promise<{ familyName: string, isCustomFont: boolean }[]>} Each font of each marked
 *   element, in document order; `isCustomFont` tells a font of the site from one of the system.
 */
async function readPieceFonts(page) {
  const session = await page.context().newCDPSession(page);
  await session.send('DOM.enable');
  await session.send('CSS.enable');
  const { root } = await session.send('DOM.getDocument');
  const { nodeIds } = await session.send('DOM.querySelectorAll', {
    nodeId: root.nodeId,
    selector: `[${PIECE_MARK_ATTRIBUTE}]`,
  });
  const fonts = [];
  for (const nodeId of nodeIds) {
    const { fonts: nodeFonts } = await session.send('CSS.getPlatformFontsForNode', { nodeId });
    fonts.push(...nodeFonts.map(({ familyName, isCustomFont }) => ({ familyName, isCustomFont })));
  }
  await session.detach();
  return fonts;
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

/**
 * Puts a Choice group of `CHOICE_TILES` at the start of the page, before the header, as a screen
 * lays it out: each tile a `<button type="button" role="radio">` in a `role="radiogroup"` group.
 *
 * @param {import('@playwright/test').Page} page The page.
 * @returns {Promise<void>}
 */
function addChoiceGroup(page) {
  return page.evaluate(
    ({ tiles, name }) => {
      const group = document.createElement('div');
      group.setAttribute('role', 'radiogroup');
      group.setAttribute('aria-label', name);
      for (const { main, sub, isChecked } of tiles) {
        const tile = document.createElement('button');
        tile.type = 'button';
        tile.className = 'ec-choice';
        tile.setAttribute('role', 'radio');
        tile.setAttribute('aria-checked', String(isChecked));
        const lines = [
          ['ec-choice__main', main],
          ['ec-choice__sub', sub],
        ];
        for (const [className, text] of lines) {
          const line = document.createElement('span');
          line.className = className;
          line.textContent = text;
          tile.append(line);
        }
        group.append(tile);
      }
      document.body.prepend(group);
    },
    { tiles: CHOICE_TILES, name: CHOICE_GROUP_NAME }
  );
}

/**
 * Reads the type of each tile of the Choice group and of its two lines, and the types that the
 * design system gives them, from probes of the page outside any button: a button does not inherit
 * the font of the page.
 *
 * @param {import('@playwright/test').Page} page The page, with the group of `addChoiceGroup`.
 * @returns {Promise<{ tileType: object, mainType: object, tiles: { tile: object,
 *   mainLine: object, subLine: object }[] }>} Each type as its family, size, weight and line
 *   height, the tiles in document order.
 */
function readChoiceTypes(page) {
  return page.evaluate(
    ({ tileFont, mainFont }) => {
      const readType = (element) => {
        const { fontFamily, fontSize, fontWeight, lineHeight } = getComputedStyle(element);
        return { fontFamily, fontSize, fontWeight, lineHeight };
      };
      const readProbeType = (font) => {
        const probe = document.createElement('span');
        probe.textContent = 'Blitz';
        Object.assign(probe.style, font);
        document.body.append(probe);
        const type = readType(probe);
        probe.remove();
        return type;
      };
      const tiles = [...document.querySelectorAll('.ec-choice')].map((tile) => ({
        tile: readType(tile),
        mainLine: readType(tile.querySelector('.ec-choice__main')),
        subLine: readType(tile.querySelector('.ec-choice__sub')),
      }));
      return { tileType: readProbeType(tileFont), mainType: readProbeType(mainFont), tiles };
    },
    { tileFont: CHOICE_TYPE, mainFont: CHOICE_MAIN_TYPE }
  );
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
        // The chess pieces too: the site serves their font since #326.
        const askedFamilies = [
          ...new Set(
            (await readPageTexts(page)).map(({ fontFamily }) => readFirstFamily(fontFamily))
          ),
        ];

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

test.describe('the font of the pieces', () => {
  for (const path of SCREEN_PATHS) {
    const expectedPreloads = BOARD_SCREEN_PATHS.includes(path) ? [PIECES_FONT_PRELOAD] : [];

    test(`is preloaded on ${path} if, and only if, the screen shows a board`, async ({ page }) => {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

      expect(await readFontPreloads(page)).toEqual(expectedPreloads);
    });
  }

  for (const path of PIECE_SCREEN_PATHS) {
    test(`draws every piece of ${path}`, async ({ page, browserName }) => {
      test.skip(browserName !== 'chromium', 'only Chromium tells which font drew a text');
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

      const pieceCount = await markPieces(page);

      expect(pieceCount).toBeGreaterThan(0);
      // Until the font is in, `font-display: swap` draws the pieces with a font of the system.
      await expect
        .poll(() => readPieceFonts(page))
        .toEqual(Array.from({ length: pieceCount }, () => PIECES_PLATFORM_FONT));
    });
  }
});

// No screen of phase 2 shows a Choice group, so the tests lay one out on the home.
test.describe('a Choice group of buttons', () => {
  test('lays out each tile in the type of the tokens, not in the default of a button', async ({
    page,
  }) => {
    await page.goto(ROUTE_PATHS.home);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await addChoiceGroup(page);

    const { tileType, mainType, tiles } = await readChoiceTypes(page);

    expect(tileType.lineHeight).not.toBe(DEFAULT_LINE_HEIGHT);
    expect(mainType.lineHeight).not.toBe(DEFAULT_LINE_HEIGHT);
    expect(tiles).toHaveLength(CHOICE_TILES.length);
    for (const [index, { tile, mainLine, subLine }] of tiles.entries()) {
      const { sub } = CHOICE_TILES[index];
      expect(tile, sub).toEqual(tileType);
      expect(mainLine, `the main line of ${sub}`).toEqual(mainType);
      expect(subLine, `the second line of ${sub}`).toEqual(tileType);
    }
  });

  test.describe('with a keyboard', () => {
    test.beforeEach(({ hasTouch }) => {
      test.skip(hasTouch, 'a touch screen has no keyboard to move the focus with');
    });

    for (const theme of Object.values(THEMES)) {
      test.describe(`in the ${theme} theme`, () => {
        test.use({ colorScheme: theme });

        test('rings each tile in brass-ink, as the buttons', async ({ page, browserName }) => {
          await page.goto(ROUTE_PATHS.home);
          await expect(page.locator('html')).toHaveAttribute(THEME_ATTRIBUTE, theme);
          await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
          await addChoiceGroup(page);
          const nextKey = getNextElementKey(browserName);

          for (const { main, sub } of CHOICE_TILES) {
            await page.keyboard.press(nextKey);

            const focused = await readFocusedElement(page);
            expect(focused.name).toBe(`${main}${sub}`);
            expect(focused.isFocusVisible, sub).toBe(true);
            expect(focused.outlineStyle, sub).toBe(FOCUS_RING.style);
            expect(focused.outlineWidth, sub).toBe(FOCUS_RING.width);
            expect(focused.outlineOffset, sub).toBe(FOCUS_RING.offset);
            expect(focused.outlineColor, sub).toBe(focused.brassInk);
            expect(
              getWorstContrast({ text: focused.outlineColor, layers: focused.layers }),
              sub
            ).toBeGreaterThanOrEqual(AA_NON_TEXT_CONTRAST_RATIO);
          }
        });
      });
    }
  });
});
