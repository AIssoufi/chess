import { THEME_ATTRIBUTE, THEMES } from '../../apps/web/src/design-system/theme/constants.js';
import { ROUTE_PATHS, SCREEN_NAMES } from '../../apps/web/src/routes/constants.js';
import { HERO_TITLE } from '../../apps/web/src/routes/Home/HomeHero/constants.js';
import { NOT_FOUND_TEXTS } from '../../apps/web/src/routes/NotFound/constants.js';
import { AA_TEXT_CONTRAST_RATIO } from '../helpers/contrast/constants.js';
import { getWorstContrast } from '../helpers/contrast/utils.js';
import { expect, test } from '../helpers/fixtures.js';
import { UNKNOWN_PATH_SAMPLE, WEB_BASE_URL } from '../helpers/web/constants.js';
import { readBox } from '../helpers/web/utils.js';

/** A desktop, the width of the « Erreur » artboard. */
const DESKTOP_VIEWPORT = Object.freeze({ width: 1440, height: 900 });

/**
 * The phones of the mobile layout: the widest, the phone of the « Hors ligne » mobile artboard and
 * the narrowest of the suite, an iPhone SE.
 */
const PHONE_VIEWPORTS = Object.freeze([
  Object.freeze({ width: 719, height: 900 }),
  Object.freeze({ width: 390, height: 844 }),
  Object.freeze({ width: 320, height: 568 }),
]);

/** The height of a large button of the design system, `control-lg`, in CSS pixels. */
const LARGE_BUTTON_HEIGHT_PX = 52;

/** The side margins of the screen on a phone, `space-6`, in CSS pixels. */
const PHONE_SIDE_MARGIN_PX = 24;

/**
 * The decimal digits to which a box matches its expected size: Firefox lays out in sixtieths of a
 * pixel, so a 52 px button can measure 51.99997 px there.
 */
const LAYOUT_PRECISION_DIGITS = 2;

/** The board of the lost knight: four by two squares of `space-9`, in CSS pixels. */
const PICTURE_SIZE_PX = Object.freeze({ width: 224, height: 112 });

/** The name of the animation that sways the knight. */
const KNIGHT_SWAY_ANIMATION = 'lost-knight-sway';

/** The computed `animation-name` of an element that does not move. */
const NO_ANIMATION = 'none';

/** The only entry of the navigation of phase 2. */
const PLAY_LINK_NAME = 'Jouer';

// The preview of apps/web sends no header, so the pages get the policy of _headers from the test.
test.use({ baseURL: WEB_BASE_URL, addPagePolicy: true });

/**
 * Finds the parts of the not-found screen that the tests read.
 *
 * @param {import('@playwright/test').Page} page The page, on the not-found screen.
 */
function findParts(page) {
  const main = page.getByRole('main');
  return {
    picture: main.locator('.lost-knight'),
    code: main.getByText(NOT_FOUND_TEXTS.code, { exact: true }),
    heading: main.getByRole('heading', { level: 1 }),
    explanation: main.locator('.not-found__text'),
    backHome: main.getByRole('link', { name: NOT_FOUND_TEXTS.backHome }),
    newGame: main.getByRole('link', { name: NOT_FOUND_TEXTS.newGame }),
  };
}

/**
 * Reads the « ? » of the badge of the picture: its color and the background colors of the boxes
 * around it, from `<html>` inward.
 *
 * @param {import('@playwright/test').Page} page The page, on the not-found screen.
 * @returns {Promise<{ color: string, layers: string[] }>} What its legibility depends on.
 */
function readBadgeMark(page) {
  return page.locator('.lost-knight__badge').evaluate((badge) => {
    const layers = [];
    for (let box = badge; box !== null; box = box.parentElement) {
      layers.unshift(getComputedStyle(box).backgroundColor);
    }
    return { color: getComputedStyle(badge).color, layers };
  });
}

/**
 * Reads the animation of the knight.
 *
 * @param {import('@playwright/test').Page} page The page, on the not-found screen.
 * @returns {Promise<string>} The computed `animation-name` of its glyph.
 */
function readKnightAnimation(page) {
  return page
    .locator('.lost-knight__glyph')
    .evaluate((glyph) => getComputedStyle(glyph).animationName);
}

test.describe('on a desktop', () => {
  test.use({ viewport: DESKTOP_VIEWPORT });

  for (const theme of Object.values(THEMES)) {
    test(`shows the « Erreur » artboard in the ${theme} theme`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: theme });
      await page.goto(UNKNOWN_PATH_SAMPLE);
      await expect(page.locator('html')).toHaveAttribute(THEME_ATTRIBUTE, theme);
      const parts = findParts(page);

      await expect(parts.code).toBeVisible();
      await expect(parts.heading).toHaveText(NOT_FOUND_TEXTS.heading);
      await expect(parts.explanation).toHaveText(NOT_FOUND_TEXTS.explanation);
      await expect(
        page.getByRole('navigation').getByRole('link', { name: PLAY_LINK_NAME })
      ).not.toHaveAttribute('aria-current');

      const picture = await readBox(parts.picture);
      expect(picture.width).toBeCloseTo(PICTURE_SIZE_PX.width, LAYOUT_PRECISION_DIGITS);
      expect(picture.height).toBeCloseTo(PICTURE_SIZE_PX.height, LAYOUT_PRECISION_DIGITS);
      const boxes = await Promise.all(
        [parts.picture, parts.code, parts.heading, parts.explanation].map(readBox)
      );
      for (let index = 1; index < boxes.length; index += 1) {
        expect(boxes[index].y).toBeGreaterThan(boxes[index - 1].y + boxes[index - 1].height);
      }
      for (const { x, width } of boxes) {
        expect(x + width / 2).toBeCloseTo(DESKTOP_VIEWPORT.width / 2, 0);
      }

      const backHome = await readBox(parts.backHome);
      const newGame = await readBox(parts.newGame);
      for (const button of [backHome, newGame]) {
        expect(button.height).toBeCloseTo(LARGE_BUTTON_HEIGHT_PX, LAYOUT_PRECISION_DIGITS);
      }
      expect(newGame.y).toBeCloseTo(backHome.y, LAYOUT_PRECISION_DIGITS);
      expect(newGame.x).toBeGreaterThan(backHome.x + backHome.width);
      const rowCenter = (backHome.x + newGame.x + newGame.width) / 2;
      expect(rowCenter).toBeCloseTo(DESKTOP_VIEWPORT.width / 2, 0);

      const mark = await readBadgeMark(page);
      expect(getWorstContrast({ text: mark.color, layers: mark.layers })).toBeGreaterThanOrEqual(
        AA_TEXT_CONTRAST_RATIO
      );
    });
  }

  test('starts a new game on one screen', async ({ page }) => {
    await page.goto(UNKNOWN_PATH_SAMPLE);

    await findParts(page).newGame.click();

    await expect(page).toHaveURL(new URL(ROUTE_PATHS.localGame, WEB_BASE_URL).href);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(SCREEN_NAMES.localGame);
  });

  test('goes back to the home screen', async ({ page }) => {
    await page.goto(UNKNOWN_PATH_SAMPLE);

    await findParts(page).backHome.click();

    await expect(page).toHaveURL(WEB_BASE_URL);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(HERO_TITLE);
  });
});

test.describe('on a phone', () => {
  for (const viewport of PHONE_VIEWPORTS) {
    test(`stacks the buttons across the screen at ${viewport.width}x${viewport.height}`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport);
      await page.goto(UNKNOWN_PATH_SAMPLE);
      const parts = findParts(page);
      await expect(parts.heading).toHaveText(NOT_FOUND_TEXTS.heading);

      const backHome = await readBox(parts.backHome);
      const newGame = await readBox(parts.newGame);
      for (const button of [backHome, newGame]) {
        expect(button.x).toBeCloseTo(PHONE_SIDE_MARGIN_PX, LAYOUT_PRECISION_DIGITS);
        expect(button.width).toBeCloseTo(
          viewport.width - 2 * PHONE_SIDE_MARGIN_PX,
          LAYOUT_PRECISION_DIGITS
        );
        expect(button.height).toBeCloseTo(LARGE_BUTTON_HEIGHT_PX, LAYOUT_PRECISION_DIGITS);
      }
      expect(newGame.y).toBeGreaterThan(backHome.y + backHome.height);

      const picture = await readBox(parts.picture);
      expect(picture.x).toBeGreaterThanOrEqual(0);
      expect(picture.x + picture.width).toBeLessThanOrEqual(viewport.width);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(viewport.width);
    });
  }
});

test('sways the knight', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto(UNKNOWN_PATH_SAMPLE);

  expect(await readKnightAnimation(page)).toBe(KNIGHT_SWAY_ANIMATION);
});

test('holds the knight still when the device asks for reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(UNKNOWN_PATH_SAMPLE);

  expect(await readKnightAnimation(page)).toBe(NO_ANIMATION);
});
