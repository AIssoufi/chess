import { COLORS } from '@chess/rules';
import { BOARD_SELECTOR, RESULT_SELECTOR } from '../app/js/rendering/constants.js';
import {
  CHECKMATE_TITLE,
  FOOLS_MATE_MOVES,
  FRAME_SELECTOR,
  LAYOUT_VIEWPORTS,
  NEW_GAME_BUTTON_NAME,
  PROMOTION_MOVES,
  PROMOTION_TITLE,
} from './helpers/board/constants.js';
import { addCapturedPieces, addMoves, playMoves } from './helpers/board/utils.js';
import {
  AA_LARGE_TEXT_CONTRAST_RATIO,
  AA_NON_TEXT_CONTRAST_RATIO,
  AA_TEXT_CONTRAST_RATIO,
} from './helpers/contrast/constants.js';
import {
  getLowestPixelContrast,
  getWorstContrast,
  parseCssColor,
  toPixelBox,
} from './helpers/contrast/utils.js';
import { expect, test } from './helpers/fixtures.js';

/** Turns played, so that the move list shows its moves. */
const FILLED_TURNS = 2;

/** Pieces captured from each side, so that the prisoners show their symbols. */
const FILLED_CAPTURES = 2;

/** A result of a game, which only shows on a final position. */
const SAMPLE_RESULT = 'Échec et mat, les noirs gagnent.';

/**
 * The texts and icons outside the game frame, with the CSS property that paints them, the elements
 * whose texts they leave out and the WCAG ratio they must reach. The title sits on the photo
 * itself, and the footer and the social icons on a 60% black backdrop over it.
 */
const PHOTO_TARGETS = Object.freeze([
  { name: 'title', selector: 'h1', paint: 'color', minRatio: AA_LARGE_TEXT_CONTRAST_RATIO },
  {
    name: 'copyright text',
    selector: '.copyright',
    paint: 'color',
    excludedSelector: 'a',
    minRatio: AA_TEXT_CONTRAST_RATIO,
  },
  {
    name: 'copyright links',
    selector: '.copyright a',
    paint: 'color',
    minRatio: AA_TEXT_CONTRAST_RATIO,
  },
  {
    name: 'social icons',
    selector: '.social-links svg',
    paint: 'fill',
    minRatio: AA_NON_TEXT_CONTRAST_RATIO,
  },
]);

/** The paint of a hidden text or icon, which leaves the pixels behind it in the screenshot. */
const HIDDEN_PAINT = 'transparent';

/** The address inside a CSS `url("…")` value, as `getComputedStyle` writes it. */
const CSS_URL_PATTERN = /url\("(.+)"\)/;

/**
 * The color that WebKit gives a button on iPhone and iPad, `-apple-system-blue` of the light
 * appearance, as `getComputedStyle` writes it: 1.86:1 on the orange of the game buttons. The
 * desktop WebKit that emulates the iPhone gives `ButtonText` instead, as Chromium does.
 */
const IOS_BUTTON_COLOR = 'rgb(0, 122, 255)';

/**
 * The default of iOS, brought back under every rule of the game: `:where()` weighs nothing, so
 * only a button whose rules set no color keeps it, as under the stylesheet of the browser.
 */
const IOS_BUTTON_STYLE = `:where(button) { color: ${IOS_BUTTON_COLOR}; }`;

/**
 * Waits until the photo of `body::before` is decoded, so that the screenshots show it rather than
 * the dark background color of the body, which every target would pass over. A missing photo fails.
 *
 * @param {import('@playwright/test').Page} page The page of the game.
 * @returns {Promise<void>}
 */
function waitForPhoto(page) {
  return page.evaluate(async (urlPattern) => {
    const { backgroundImage } = getComputedStyle(document.body, '::before');
    const [, url] = backgroundImage.match(new RegExp(urlPattern)) ?? [];
    const photo = new Image();
    photo.src = url;
    await photo.decode();
  }, CSS_URL_PATTERN.source);
}

/**
 * Adds a style to the current document, as the fixtures do. A test runs it as an init script, so
 * in every document the page loads, before its own scripts; the sheet is built from a script,
 * since the Content Security Policy of the page refuses an inline style.
 *
 * @param {string} style The style to add.
 */
function adoptStyle(style) {
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(style);
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
}

/**
 * Reads the color of the label of a button and the background colors of the boxes around it,
 * from the root of the page inward, the button's own last.
 *
 * @param {import('@playwright/test').Locator} button The button.
 * @returns {Promise<{ color: string, layers: string[] }>} The colors, as computed.
 */
function readButtonColors(button) {
  return button.evaluate((element) => {
    const layers = [];
    for (let box = element; box !== null; box = box.parentElement) {
      layers.unshift(getComputedStyle(box).backgroundColor);
    }
    return { color: getComputedStyle(element).color, layers };
  });
}

/**
 * Checks that the label of each button keeps the color of the game rather than the blue of iOS,
 * and reaches a WCAG ratio against its background, at rest and under the pointer, which turns
 * the pieces of the promotion choice orange.
 *
 * @param {object} params
 * @param {import('@playwright/test').Locator} params.buttons The buttons, at least one.
 * @param {number} params.minRatio The lowest contrast ratio of their labels.
 * @returns {Promise<void>}
 */
async function expectReadableButtons({ buttons, minRatio }) {
  // `all()` lists the buttons at once: a dialog opened by the last move may not show them yet.
  await expect(buttons.first()).toBeVisible();
  for (const button of await buttons.all()) {
    const name = (await button.getAttribute('aria-label')) ?? (await button.innerText());
    const atRest = await readButtonColors(button);
    await button.hover();
    const hovered = await readButtonColors(button);

    const states = [
      ['at rest', atRest],
      ['hovered', hovered],
    ];
    for (const [state, { color, layers }] of states) {
      const label = `${name} (${state})`;
      expect(color, label).not.toBe(IOS_BUTTON_COLOR);
      expect(getWorstContrast({ text: color, layers }), label).toBeGreaterThanOrEqual(minRatio);
    }
  }
}

/**
 * Hides a text or an icon of `PHOTO_TARGETS` for the screenshots, by an inline style that the
 * Content Security Policy allows and that wins over the hover rules.
 *
 * @param {object} params
 * @param {import('@playwright/test').Page} params.page The page of the game.
 * @param {(typeof PHOTO_TARGETS)[number]} params.target The text or the icon.
 * @returns {Promise<string>} Its computed paint, read before hiding it.
 */
function hideTarget({ page, target }) {
  return page.locator(target.selector).evaluateAll(
    (elements, { paint, hiddenPaint }) => {
      const color = getComputedStyle(elements[0]).getPropertyValue(paint);
      for (const element of elements) element.style.setProperty(paint, hiddenPaint, 'important');
      return color;
    },
    { paint: target.paint, hiddenPaint: HIDDEN_PAINT }
  );
}

/**
 * Reads the boxes of a text or an icon of `PHOTO_TARGETS` in the viewport: the lines of its texts,
 * those inside `excludedSelector` left out, or the whole box of an icon.
 *
 * @param {object} params
 * @param {import('@playwright/test').Page} params.page The page of the game.
 * @param {(typeof PHOTO_TARGETS)[number]} params.target The text or the icon.
 * @returns {Promise<{ x: number, y: number, width: number, height: number }[]>} The boxes, in CSS
 *   pixels from the top left corner of the viewport.
 */
function readTargetRects({ page, target }) {
  return page.locator(target.selector).evaluateAll(
    (elements, { isIcon, excludedSelector }) => {
      const toPlainRect = ({ x, y, width, height }) => ({ x, y, width, height });
      if (isIcon) return elements.map((element) => toPlainRect(element.getBoundingClientRect()));

      return elements.flatMap((element) => {
        const rects = [];
        const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
        for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
          const isBlank = node.textContent.trim() === '';
          const isExcluded =
            excludedSelector !== undefined && node.parentElement.closest(excludedSelector) !== null;
          if (isBlank || isExcluded) continue;

          const range = document.createRange();
          range.selectNodeContents(node);
          rects.push(...[...range.getClientRects()].map(toPlainRect));
        }
        return rects;
      });
    },
    { isIcon: target.paint === 'fill', excludedSelector: target.excludedSelector }
  );
}

/**
 * Reads the pixels of boxes of a PNG screenshot, which a canvas of the page decodes.
 *
 * @param {object} params
 * @param {import('@playwright/test').Page} params.page A page with no Content Security Policy,
 *   which would refuse the image of the screenshot.
 * @param {Buffer} params.screenshot The PNG screenshot.
 * @param {{ x: number, y: number, width: number, height: number }[]} params.boxes The whole pixels
 *   to read, inside the screenshot.
 * @returns {Promise<number[]>} The red, green, blue and alpha values of each pixel, box by box.
 */
function readPixels({ page, screenshot, boxes }) {
  return page.evaluate(
    async ({ data, boxes }) => {
      const image = new Image();
      image.src = `data:image/png;base64,${data}`;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = image.width;
      canvas.height = image.height;
      const context = canvas.getContext('2d');
      context.drawImage(image, 0, 0);
      return boxes.flatMap(({ x, y, width, height }) => [
        ...context.getImageData(x, y, width, height).data,
      ]);
    },
    { data: screenshot.toString('base64'), boxes }
  );
}

/**
 * Reads every visible text of the game frame outside the board, with its color and the background
 * colors of the boxes around it, from the frame inward. The board squares paint their own opaque
 * colors, so their texts are left out.
 *
 * @param {import('@playwright/test').Page} page The page of the game.
 * @returns {Promise<{ text: string, color: string, layers: string[] }[]>} The texts.
 */
function readFrameTexts(page) {
  return page.locator(FRAME_SELECTOR).evaluate((frame, boardSelector) => {
    const frameParent = frame.parentElement;
    const texts = [];
    const walker = document.createTreeWalker(frame, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
      const element = node.parentElement;
      const isBlank = node.textContent.trim() === '';
      const isOnBoard = element.closest(boardSelector) !== null;
      const range = document.createRange();
      range.selectNodeContents(node);
      const isHidden = range.getClientRects().length === 0;
      if (isBlank || isOnBoard || isHidden) continue;

      const layers = [];
      for (let box = element; box !== frameParent; box = box.parentElement) {
        layers.unshift(getComputedStyle(box).backgroundColor);
      }
      texts.push({ text: node.textContent.trim(), color: getComputedStyle(element).color, layers });
    }
    return texts;
  }, BOARD_SELECTOR);
}

// The contrast is read on the page as a visitor sees it, so the photo keeps the blur that the
// fixtures lift everywhere else. The pixel test also takes its screenshots on a page of its own,
// which the init script of the fixtures never reaches.
test.use({ keepPhotoBlur: true });

for (const viewport of LAYOUT_VIEWPORTS) {
  const { width, height } = viewport;

  test.describe(`at ${width}x${height}`, () => {
    // The blinking of the side to move fades its green, which the reduced motion rule stops.
    test.use({ viewport, reducedMotion: 'reduce' });

    test('keeps every text of the game frame at WCAG AA over any photo', async ({ page }) => {
      await page.goto('/');
      const emptyGameTexts = await readFrameTexts(page);
      await addMoves({ page, turns: FILLED_TURNS });
      for (const color of COLORS) {
        await addCapturedPieces({ page, color, count: FILLED_CAPTURES });
      }
      await page.locator(RESULT_SELECTOR).evaluate((node, text) => {
        node.textContent = text;
      }, SAMPLE_RESULT);
      const texts = [...emptyGameTexts, ...(await readFrameTexts(page))];

      expect(texts.length).toBeGreaterThan(0);
      for (const { text, color, layers } of texts) {
        expect(getWorstContrast({ text: color, layers }), text).toBeGreaterThanOrEqual(
          AA_TEXT_CONTRAST_RATIO
        );
      }
    });

    // The title has no background color, and the footer and the social icons a translucent one
    // that lets the photo through. Their paint turns transparent, which leaves the backdrops in
    // the screenshot, so their contrast is read from the pixels behind them, photo included: a
    // white photo would fail the title.
    test('keeps the title, the footer and the social icons at WCAG AA over the photo', async ({
      context,
    }) => {
      // A page of its own, out of the Content Security Policy of the fixtures: WebKit injects a
      // stylesheet for each screenshot, which that policy refuses.
      const page = await context.newPage();
      await page.goto('/');
      await page.evaluate(() => document.fonts.ready);
      await waitForPhoto(page);
      const colors = [];
      for (const target of PHOTO_TARGETS) colors.push(await hideTarget({ page, target }));

      for (const [index, target] of PHOTO_TARGETS.entries()) {
        await page.locator(target.selector).first().scrollIntoViewIfNeeded();
        const rects = await readTargetRects({ page, target });
        const boxes = rects.map((rect) => toPixelBox({ rect, width, height })).filter(Boolean);
        const screenshot = await page.screenshot({ scale: 'css' });
        const pixels = await readPixels({ page, screenshot, boxes });
        const foreground = parseCssColor(colors[index]);

        expect(foreground, target.name).not.toBeNull();
        const ratio = getLowestPixelContrast({ foreground, pixels });
        expect(ratio, target.name).not.toBeNull();
        expect(ratio, target.name).toBeGreaterThanOrEqual(target.minRatio);
      }
      await page.close();
    });
  });
}

// Every button gets the blue that WebKit gives buttons on iOS, under the rules of the game, so
// that a rule losing its color shows that blue in every project, as on an iPhone (#193).
test.describe('with the button color of Safari on iOS', () => {
  // These tests read computed colors, not pixels: the photo behind needs no blur, which makes
  // WebKit on the Linux CI image slow to play a game.
  test.use({ keepPhotoBlur: false });

  test.beforeEach(async ({ page }) => {
    await page.addInitScript(adoptStyle, IOS_BUTTON_STYLE);
    await page.goto('/');
  });

  test('keeps the label of the new game button dark and at WCAG AA', async ({ page }) => {
    await expectReadableButtons({
      buttons: page.getByRole('button', { name: NEW_GAME_BUTTON_NAME }),
      minRatio: AA_TEXT_CONTRAST_RATIO,
    });
  });

  test('keeps the labels of the game over dialog dark and at WCAG AA', async ({ page }) => {
    await playMoves({ page, moves: FOOLS_MATE_MOVES });

    await expectReadableButtons({
      buttons: page.getByRole('dialog', { name: CHECKMATE_TITLE }).getByRole('button'),
      minRatio: AA_TEXT_CONTRAST_RATIO,
    });
  });

  // The pieces, 3.5rem high, are large text.
  test('keeps the pieces of the promotion choice dark and at WCAG AA', async ({ page }) => {
    await playMoves({ page, moves: PROMOTION_MOVES });

    await expectReadableButtons({
      buttons: page.getByRole('dialog', { name: PROMOTION_TITLE }).getByRole('button'),
      minRatio: AA_LARGE_TEXT_CONTRAST_RATIO,
    });
  });
});
