import { ACCOUNT_ENTRY_TEXTS } from '../apps/web/src/App/AppShell/AppHeader/AccountEntry/constants.js';
import { THEME_ATTRIBUTE, THEMES } from '../apps/web/src/design-system/theme/constants.js';
import { SITE_TITLE, TITLE_SEPARATOR } from '../apps/web/src/hooks/useDocumentTitle/constants.js';
import { ROUTE_PATHS, SCREEN_NAMES } from '../apps/web/src/routes/constants.js';
import { CONTACT_EMAIL, PRIVACY_SECTIONS } from '../apps/web/src/routes/Privacy/constants.js';
import { expect, test } from './helpers/fixtures.js';
import { expectBrassFocusRing, getNextElementKey, readBox } from './helpers/web/utils.js';

/** The widths of the layout checks: wide screens, both sides of the breakpoint, and phones. */
const LAYOUT_VIEWPORTS = Object.freeze([
  { width: 1440, height: 900 },
  { width: 720, height: 800 },
  { width: 719, height: 800 },
  { width: 390, height: 844 },
  { width: 320, height: 568 },
]);

/** The widest column of the policy, `board-game`, in CSS pixels. */
const COLUMN_MAX_WIDTH_PX = 600;

/** The narrowest side margin of the policy, `space-4`, in CSS pixels. */
const SIDE_MARGIN_MIN_PX = 16;

/** The window of the keyboard checks. */
const WIDE_VIEWPORT = Object.freeze({ width: 1440, height: 900 });

/** The title of the document of the policy. */
const PRIVACY_TITLE = `${SCREEN_NAMES.privacy}${TITLE_SEPARATOR}${SITE_TITLE}`;

/**
 * The screens that link to the policy at their bottom, as the designer decided in deviation #415,
 * with the landmark that holds the link: the settings, under their note, and the footer of the
 * home. The screen « Connexion et inscription » will be the third one.
 */
const LINK_PLACES = Object.freeze([
  { screen: 'settings', path: ROUTE_PATHS.settings, landmark: 'main' },
  { screen: 'home', path: ROUTE_PATHS.home, landmark: 'contentinfo' },
]);

/**
 * Presses a link as the project would: a tap on a touch screen, a click elsewhere.
 *
 * @param {import('@playwright/test').Locator} locator The link.
 * @returns {Promise<void>}
 */
function press(locator) {
  const isTouchProject = Boolean(test.info().project.use.hasTouch);
  return isTouchProject ? locator.tap() : locator.click();
}

/**
 * Reads how far the window is scrolled down.
 *
 * @param {import('@playwright/test').Page} page The page.
 * @returns {Promise<number>} The scroll position, in CSS pixels.
 */
function readScrollY(page) {
  return page.evaluate(() => window.scrollY);
}

for (const { screen, path, landmark } of LINK_PLACES) {
  test(`opens at its top from the link at the bottom of the ${screen}`, async ({ page }) => {
    await page.goto(path);
    const link = page.getByRole(landmark).getByRole('link', { name: SCREEN_NAMES.privacy });
    await link.scrollIntoViewIfNeeded();
    expect(await readScrollY(page)).toBeGreaterThan(0);

    await press(link);

    await expect(page).toHaveURL(new RegExp(`${ROUTE_PATHS.privacy}$`));
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(SCREEN_NAMES.privacy);
    await expect(page).toHaveTitle(PRIVACY_TITLE);
    await expect.poll(() => readScrollY(page)).toBe(0);
  });
}

test('loads directly, every section in order, and leads back to the settings', async ({ page }) => {
  await page.goto(ROUTE_PATHS.privacy);

  await expect(page).toHaveTitle(PRIVACY_TITLE);
  await expect(page.getByRole('heading', { level: 2 })).toHaveText(
    PRIVACY_SECTIONS.map(({ title }) => title)
  );
  const main = page.getByRole('main');
  await expect(main.getByRole('link', { name: CONTACT_EMAIL })).toHaveAttribute(
    'href',
    `mailto:${CONTACT_EMAIL}`
  );

  await press(main.getByRole('link', { name: SCREEN_NAMES.settings }));

  await expect(page).toHaveURL(new RegExp(`${ROUTE_PATHS.settings}$`));
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(SCREEN_NAMES.settings);
});

for (const viewport of LAYOUT_VIEWPORTS) {
  test.describe(`at ${viewport.width} px`, () => {
    test.use({ viewport });

    test('fits the screen, in one column of reading width', async ({ page }) => {
      await page.goto(ROUTE_PATHS.privacy);
      const heading = page.getByRole('heading', { level: 1 });
      await expect(heading).toBeVisible();

      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(viewport.width);
      expect(await heading.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(
        true
      );
      const boxes = [
        await readBox(heading),
        ...(await Promise.all(
          PRIVACY_SECTIONS.map(({ title }) => readBox(page.getByRole('region', { name: title })))
        )),
      ];
      for (const box of boxes) {
        expect(box.x).toBeGreaterThanOrEqual(SIDE_MARGIN_MIN_PX);
        expect(box.x + box.width).toBeLessThanOrEqual(viewport.width - SIDE_MARGIN_MIN_PX);
        expect(box.width).toBeLessThanOrEqual(COLUMN_MAX_WIDTH_PX);
        expect(box.x).toBeCloseTo(boxes[0].x, 0);
      }
    });
  });
}

test.describe('with the keyboard', () => {
  test.skip(({ hasTouch }) => hasTouch, 'a touch screen has no keyboard to move the focus with');
  test.use({ viewport: WIDE_VIEWPORT });

  for (const theme of Object.values(THEMES)) {
    test(`rings each link of the policy in the ${theme} theme`, async ({ page, browserName }) => {
      await page.emulateMedia({ colorScheme: theme });
      await page.goto(ROUTE_PATHS.privacy);
      await expect(page.locator('html')).toHaveAttribute(THEME_ATTRIBUTE, theme);
      const main = page.getByRole('main');
      const focusOrder = [
        main.getByRole('link', { name: SCREEN_NAMES.settings }),
        main.getByRole('link', { name: CONTACT_EMAIL }),
      ];
      await page
        .getByRole('banner')
        .getByRole('link', { name: ACCOUNT_ENTRY_TEXTS.signIn })
        .focus();

      for (const link of focusOrder) {
        await page.keyboard.press(getNextElementKey(browserName));

        await expect(link).toBeFocused();
        await expectBrassFocusRing(page);
      }
    });
  }
});
