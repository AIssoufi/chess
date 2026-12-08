import { THEME_TOGGLE_LABELS } from '../../apps/web/src/App/AppShell/AppHeader/ThemeToggle/constants.js';
import {
  THEME_ATTRIBUTE,
  THEME_STORAGE_KEY,
  THEMES,
} from '../../apps/web/src/design-system/theme/constants.js';
import {
  SITE_TITLE,
  TITLE_SEPARATOR,
} from '../../apps/web/src/hooks/useDocumentTitle/constants.js';
import { ROUTE_PATHS, SCREEN_NAMES } from '../../apps/web/src/routes/constants.js';
import { HERO_TITLE } from '../../apps/web/src/routes/Home/HomeHero/constants.js';
import { AA_NON_TEXT_CONTRAST_RATIO } from '../helpers/contrast/constants.js';
import { getWorstContrast } from '../helpers/contrast/utils.js';
import { expect, test } from '../helpers/fixtures.js';
import { DEVICE_THEMES, UNKNOWN_PATH_SAMPLE, WEB_BASE_URL } from '../helpers/web/constants.js';

/** Each screen of the app, with its heading and the title of its document. */
const SCREENS = Object.freeze([
  { path: ROUTE_PATHS.home, name: HERO_TITLE, title: SITE_TITLE },
  ...['computerSettings', 'localGame', 'computerGame'].map((key) => ({
    path: ROUTE_PATHS[key],
    name: SCREEN_NAMES[key],
    title: `${SCREEN_NAMES[key]}${TITLE_SEPARATOR}${SITE_TITLE}`,
  })),
  {
    path: UNKNOWN_PATH_SAMPLE,
    name: SCREEN_NAMES.notFound,
    title: `${SCREEN_NAMES.notFound}${TITLE_SEPARATOR}${SITE_TITLE}`,
  },
]);

/** The label of the link of the logo, which leads home. */
const LOGO_LINK_NAME = 'Échecs, accueil';

/** The label of the link to the code of the site. */
const SOURCE_CODE_LINK_NAME = 'Code source sur GitHub (nouvel onglet)';

/** The only entry of the navigation of phase 2. */
const PLAY_LINK_NAME = 'Jouer';

/** The link back home of the not-found screen, a primary button of the design system. */
const BACK_HOME_LINK_NAME = "Retour à l'accueil";

/** The narrowest width of a wide screen, where the header shows the navigation. */
const WIDE_VIEWPORT = Object.freeze({ width: 720, height: 600 });

/** The widest width of a phone, where the header takes its mobile form. */
const PHONE_VIEWPORT = Object.freeze({ width: 719, height: 600 });

/** The narrowest phone of the suite, an iPhone SE. */
const NARROWEST_VIEWPORT = Object.freeze({ width: 320, height: 568 });

/**
 * The height of the header on a wide screen, in CSS pixels: the 44 px of its icon buttons, the
 * 12 px of `space-3` above and below them, and the 1 px of the line under it.
 */
const WIDE_HEADER_HEIGHT_PX = 69;

/** The height of the mobile header of the design system, `space-9`, in CSS pixels. */
const PHONE_HEADER_HEIGHT_PX = 56;

/** The side of an icon button of the design system, `icon-button`, in CSS pixels. */
const ICON_BUTTON_SIDE_PX = 44;

/** The side of the mark of the logo, `space-7` on a wide screen and `space-6` on a phone. */
const MARK_SIDES_PX = Object.freeze({ wide: 32, phone: 24 });

/** The width of the focus ring, as `.ec-btn` of the design system draws it. */
const FOCUS_RING_WIDTH = '2px';

/**
 * The key that moves the focus to the next element of the page, links and buttons included:
 * Safari, and so WebKit, skips them on Tab alone, and reaches them on Option+Tab.
 */
const NEXT_ELEMENT_KEYS = Object.freeze({ webkit: 'Alt+Tab' });

/** The key that moves the focus to the next element in the other browsers. */
const DEFAULT_NEXT_ELEMENT_KEY = 'Tab';

// The preview of apps/web sends no header, so the pages get the policy of _headers from the test.
test.use({ baseURL: WEB_BASE_URL, addPagePolicy: true });

/**
 * Reads the box of an element of the page, in CSS pixels.
 *
 * @param {import('@playwright/test').Locator} locator The element.
 * @returns {Promise<{ x: number, y: number, width: number, height: number }>} Its box.
 */
async function readBox(locator) {
  const box = await locator.boundingBox();
  if (box === null) throw new Error(`No box for ${locator}`);
  return box;
}

/**
 * Reads the element that has the focus: its name, whether it shows the keyboard focus, its ring,
 * the color of `--brass-ink` and the backgrounds behind it, from `<html>` inward.
 *
 * @param {import('@playwright/test').Page} page The page.
 * @returns {Promise<{ name: string, isFocusVisible: boolean, outlineStyle: string,
 *   outlineWidth: string, outlineColor: string, brassInk: string, layers: string[] }>} What it
 *   shows.
 */
function readFocusedElement(page) {
  return page.evaluate(() => {
    const element = document.activeElement;
    const style = getComputedStyle(element);
    const probe = document.createElement('span');
    probe.style.color = 'var(--brass-ink)';
    document.body.append(probe);
    const brassInk = getComputedStyle(probe).color;
    probe.remove();
    const layers = [];
    for (let box = element.parentElement; box !== null; box = box.parentElement) {
      layers.unshift(getComputedStyle(box).backgroundColor);
    }
    return {
      name: element.getAttribute('aria-label') ?? element.textContent.trim(),
      isFocusVisible: element.matches(':focus-visible'),
      outlineStyle: style.outlineStyle,
      outlineWidth: style.outlineWidth,
      outlineColor: style.outlineColor,
      brassInk,
      layers,
    };
  });
}

for (const { path, name, title } of SCREENS) {
  test(`shows ${path} under the header, whose logo leads home`, async ({ page }) => {
    await page.goto(path);

    await expect(page.getByRole('heading', { level: 1 })).toHaveText(name);
    await expect(page).toHaveTitle(title);
    const header = page.getByRole('banner');
    await expect(header).toBeVisible();
    expect(
      await header.evaluate(
        (element) => element.nextElementSibling === document.querySelector('main')
      )
    ).toBe(true);

    await header.getByRole('link', { name: LOGO_LINK_NAME }).click();

    await expect(page).toHaveURL(WEB_BASE_URL);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(HERO_TITLE);
    await expect(page).toHaveTitle(SITE_TITLE);
  });
}

for (const { colorScheme, theme } of DEVICE_THEMES) {
  test.describe(`on a device of the ${colorScheme} appearance`, () => {
    test.use({ colorScheme });

    test(`switches from the ${theme} theme to the other, and keeps the choice`, async ({
      page,
    }) => {
      const otherTheme = theme === THEMES.dark ? THEMES.light : THEMES.dark;
      const html = page.locator('html');
      await page.goto(ROUTE_PATHS.localGame);
      await expect(html).toHaveAttribute(THEME_ATTRIBUTE, theme);

      await page.getByRole('button', { name: THEME_TOGGLE_LABELS[theme] }).click();

      await expect(html).toHaveAttribute(THEME_ATTRIBUTE, otherTheme);
      expect(await page.evaluate((key) => localStorage.getItem(key), THEME_STORAGE_KEY)).toBe(
        otherTheme
      );

      await page.reload();

      await expect(html).toHaveAttribute(THEME_ATTRIBUTE, otherTheme);
      await page.getByRole('button', { name: THEME_TOGGLE_LABELS[otherTheme] }).click();
      await expect(html).toHaveAttribute(THEME_ATTRIBUTE, theme);

      await page.reload();

      await expect(html).toHaveAttribute(THEME_ATTRIBUTE, theme);
      await expect(page.getByRole('button', { name: THEME_TOGGLE_LABELS[theme] })).toBeVisible();
    });
  });
}

test.describe('with the keyboard', () => {
  test.skip(({ hasTouch }) => hasTouch, 'a touch screen has no keyboard to move the focus with');
  test.use({ viewport: WIDE_VIEWPORT });

  for (const theme of Object.values(THEMES)) {
    test(`rings each control, the header first, in the ${theme} theme`, async ({
      page,
      browserName,
    }) => {
      await page.emulateMedia({ colorScheme: theme });
      await page.goto(UNKNOWN_PATH_SAMPLE);
      await expect(page.locator('html')).toHaveAttribute(THEME_ATTRIBUTE, theme);
      const nextKey = NEXT_ELEMENT_KEYS[browserName] ?? DEFAULT_NEXT_ELEMENT_KEY;
      const focusOrder = [
        LOGO_LINK_NAME,
        PLAY_LINK_NAME,
        THEME_TOGGLE_LABELS[theme],
        SOURCE_CODE_LINK_NAME,
        BACK_HOME_LINK_NAME,
      ];

      for (const expectedName of focusOrder) {
        await page.keyboard.press(nextKey);

        const focused = await readFocusedElement(page);
        expect(focused.name).toBe(expectedName);
        expect(focused.isFocusVisible, expectedName).toBe(true);
        expect(focused.outlineStyle, expectedName).toBe('solid');
        expect(focused.outlineWidth, expectedName).toBe(FOCUS_RING_WIDTH);
        expect(focused.outlineColor, expectedName).toBe(focused.brassInk);
        expect(
          getWorstContrast({ text: focused.outlineColor, layers: focused.layers }),
          expectedName
        ).toBeGreaterThanOrEqual(AA_NON_TEXT_CONTRAST_RATIO);
      }
    });
  }
});

test.describe('on a wide screen', () => {
  test.use({ viewport: WIDE_VIEWPORT });

  test('lines up the logo, the navigation and the controls in one row', async ({ page }) => {
    await page.goto(ROUTE_PATHS.computerSettings);

    const header = page.getByRole('banner');
    const play = header.getByRole('link', { name: PLAY_LINK_NAME });
    await expect(play).toBeVisible();
    await expect(play).toHaveAttribute('aria-current', 'true');
    expect((await readBox(header)).height).toBe(WIDE_HEADER_HEIGHT_PX);
    const mark = header.locator('.header-logo__mark');
    expect(await readBox(mark)).toMatchObject({
      width: MARK_SIDES_PX.wide,
      height: MARK_SIDES_PX.wide,
    });

    const parts = [
      header.getByRole('link', { name: LOGO_LINK_NAME }),
      play,
      header.getByRole('link', { name: SOURCE_CODE_LINK_NAME }),
    ];
    const centers = await Promise.all(
      parts.map(async (part) => {
        const { y, height } = await readBox(part);
        return y + height / 2;
      })
    );
    for (const center of centers) expect(center).toBeCloseTo(centers[0], 0);
  });
});

test.describe('on a phone', () => {
  test.use({ viewport: PHONE_VIEWPORT });

  test('takes the mobile header: 56 px high, without the navigation', async ({ page }) => {
    await page.goto(ROUTE_PATHS.localGame);

    const header = page.getByRole('banner');
    await expect(header.getByRole('navigation')).toBeHidden();
    expect((await readBox(header)).height).toBe(PHONE_HEADER_HEIGHT_PX);
    expect(await readBox(header.locator('.header-logo__mark'))).toMatchObject({
      width: MARK_SIDES_PX.phone,
      height: MARK_SIDES_PX.phone,
    });
    for (const control of [
      header.getByRole('button', { name: /^Passer au thème / }),
      header.getByRole('link', { name: SOURCE_CODE_LINK_NAME }),
    ]) {
      expect(await readBox(control)).toMatchObject({
        width: ICON_BUTTON_SIDE_PX,
        height: ICON_BUTTON_SIDE_PX,
      });
    }
  });

  test.describe('on the narrowest phone', () => {
    test.use({ viewport: NARROWEST_VIEWPORT });

    test('keeps the header inside the screen', async ({ page }) => {
      await page.goto(UNKNOWN_PATH_SAMPLE);

      const header = page.getByRole('banner');
      const source = await readBox(header.getByRole('link', { name: SOURCE_CODE_LINK_NAME }));
      expect(source.x + source.width).toBeLessThanOrEqual(NARROWEST_VIEWPORT.width);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
        NARROWEST_VIEWPORT.width
      );
    });
  });
});
