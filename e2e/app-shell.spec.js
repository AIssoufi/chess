import { ACCOUNT_ENTRY_TEXTS } from '../apps/web/src/App/AppShell/AppHeader/AccountEntry/constants.js';
import { THEME_TOGGLE_LABELS } from '../apps/web/src/App/AppShell/AppHeader/ThemeToggle/constants.js';
import {
  THEME_ATTRIBUTE,
  THEME_STORAGE_KEY,
  THEMES,
} from '../apps/web/src/design-system/theme/constants.js';
import { SITE_TITLE, TITLE_SEPARATOR } from '../apps/web/src/hooks/useDocumentTitle/constants.js';
import { COMPUTER_SETTINGS_TEXTS } from '../apps/web/src/routes/ComputerSettings/constants.js';
import { ROUTE_PATHS, SCREEN_NAMES } from '../apps/web/src/routes/constants.js';
import { HERO_TITLE } from '../apps/web/src/routes/Home/HomeHero/constants.js';
import { NOT_FOUND_TEXTS } from '../apps/web/src/routes/NotFound/constants.js';
import { PRIVACY_SECTIONS } from '../apps/web/src/routes/Privacy/constants.js';
import { AA_NON_TEXT_CONTRAST_RATIO } from './helpers/contrast/constants.js';
import { getWorstContrast } from './helpers/contrast/utils.js';
import { expect, test } from './helpers/fixtures.js';
import { DEVICE_THEMES, FOCUS_RING, UNKNOWN_PATH_SAMPLE } from './helpers/web/constants.js';
import { getNextElementKey, openScreen, readBox, readFocusedElement } from './helpers/web/utils.js';
import { SITE_URL } from './helpers/server/constants.js';

/**
 * Each screen of the app, with its heading and the title of its document. Both screens of the
 * computer are headed « Contre l’ordinateur », as their artboards are.
 */
const SCREENS = Object.freeze([
  { path: ROUTE_PATHS.home, name: HERO_TITLE, title: SITE_TITLE },
  ...[
    { key: 'computerSettings', name: COMPUTER_SETTINGS_TEXTS.heading },
    { key: 'localGame', name: SCREEN_NAMES.localGame },
    { key: 'computerGame', name: COMPUTER_SETTINGS_TEXTS.heading },
    { key: 'settings', name: SCREEN_NAMES.settings },
    { key: 'privacy', name: SCREEN_NAMES.privacy },
  ].map(({ key, name }) => ({
    path: ROUTE_PATHS[key],
    name,
    title: `${SCREEN_NAMES[key]}${TITLE_SEPARATOR}${SITE_TITLE}`,
  })),
  {
    path: UNKNOWN_PATH_SAMPLE,
    name: NOT_FOUND_TEXTS.heading,
    title: `${SCREEN_NAMES.notFound}${TITLE_SEPARATOR}${SITE_TITLE}`,
  },
]);

/** The label of the link of the logo, which leads home. */
const LOGO_LINK_NAME = 'Échecs, accueil';

/** The label of the link to the settings, the name of their screen. */
const SETTINGS_LINK_NAME = SCREEN_NAMES.settings;

/** The label of the link to the code of the site. */
const SOURCE_CODE_LINK_NAME = 'Code source sur GitHub (nouvel onglet)';

/** The link of the header to the sign-in screen, for a visitor, on a wide screen and on a phone. */
const SIGN_IN_LINK_NAMES = Object.freeze({
  wide: ACCOUNT_ENTRY_TEXTS.signIn,
  phone: ACCOUNT_ENTRY_TEXTS.signInShort,
});

/** The only entry of the navigation of phase 2. */
const PLAY_LINK_NAME = 'Jouer';

/** The link back home of the not-found screen, a primary button of the design system. */
const BACK_HOME_LINK_NAME = 'Retour à l’accueil';

/** The link to a new game of the not-found screen, a secondary button of the design system. */
const NEW_GAME_LINK_NAME = 'Nouvelle partie';

/** The narrowest width of a wide screen, where the header shows the navigation. */
const WIDE_VIEWPORT = Object.freeze({ width: 720, height: 600 });

/** The widest width of a phone, where the header takes its mobile form. */
const PHONE_VIEWPORT = Object.freeze({ width: 719, height: 600 });

/** The narrowest phone of the suite, an iPhone SE. */
const NARROWEST_VIEWPORT = Object.freeze({ width: 320, height: 568 });

/** The phone of the mobile artboards of the mockup. */
const ARTBOARD_PHONE_VIEWPORT = Object.freeze({ width: 390, height: 844 });

/** The link of the home to the settings of a game against the computer, at its bottom. */
const COMPUTER_LINK_NAME = 'Défier l’ordinateur';

/** The section of the privacy policy that its address with a fragment opens on. */
const COOKIES_SECTION = PRIVACY_SECTIONS.find(({ id }) => id === 'cookies');

/** The files of the fonts of the site, which a test holds back to open a screen in the fallback. */
const FONT_FILES = '**/*.woff2';

/**
 * Reads how far the window is scrolled down.
 *
 * @param {import('@playwright/test').Page} page The page.
 * @returns {Promise<number>} The scroll position, in CSS pixels.
 */
function readScrollY(page) {
  return page.evaluate(() => window.scrollY);
}

/**
 * Reads how far down the window can scroll, at the bottom of the page.
 *
 * @param {import('@playwright/test').Page} page The page.
 * @returns {Promise<number>} The largest scroll position, in CSS pixels.
 */
function readMaxScrollY(page) {
  return page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight);
}

/**
 * The height of the header on a wide screen, in CSS pixels: the 44 px of its icon buttons, the
 * 12 px of `space-3` above and below them, and the 1 px of the line under it.
 */
const WIDE_HEADER_HEIGHT_PX = 69;

/** The height of the mobile header of the design system, `space-9`, in CSS pixels. */
const PHONE_HEADER_HEIGHT_PX = 56;

/** The side of an icon button of the design system, `icon-button`, in CSS pixels. */
const ICON_BUTTON_SIDE_PX = 44;

/**
 * The decimal digits to which a side of the header is compared: Firefox counts in sixtieths of a
 * pixel, so a button that « Connexion », of a width in fractions of a pixel, moves by a fraction
 * measures 44.00003 px there.
 */
const BOX_PRECISION_DIGITS = 2;

/** The side of the mark of the logo, `space-7` on a wide screen and `space-6` on a phone. */
const MARK_SIDES_PX = Object.freeze({ wide: 32, phone: 24 });

for (const { path, name, title } of SCREENS) {
  test(`shows ${path} under the header, whose logo leads home`, async ({ page }) => {
    await openScreen({ page, path });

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

    await expect(page).toHaveURL(SITE_URL);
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
      const nextKey = getNextElementKey(browserName);
      const focusOrder = [
        LOGO_LINK_NAME,
        PLAY_LINK_NAME,
        THEME_TOGGLE_LABELS[theme],
        SETTINGS_LINK_NAME,
        SOURCE_CODE_LINK_NAME,
        SIGN_IN_LINK_NAMES.wide,
        BACK_HOME_LINK_NAME,
        NEW_GAME_LINK_NAME,
      ];

      for (const expectedName of focusOrder) {
        await page.keyboard.press(nextKey);

        const focused = await readFocusedElement(page);
        expect(focused.name).toBe(expectedName);
        expect(focused.isFocusVisible, expectedName).toBe(true);
        expect(focused.outlineStyle, expectedName).toBe(FOCUS_RING.style);
        expect(focused.outlineWidth, expectedName).toBe(FOCUS_RING.width);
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
    const mark = header.locator('.logo-mark');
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
    expect(await readBox(header.locator('.logo-mark'))).toMatchObject({
      width: MARK_SIDES_PX.phone,
      height: MARK_SIDES_PX.phone,
    });
    for (const control of [
      header.getByRole('button', { name: /^Passer au thème / }),
      header.getByRole('link', { name: SETTINGS_LINK_NAME }),
      header.getByRole('link', { name: SOURCE_CODE_LINK_NAME }),
    ]) {
      const { width, height } = await readBox(control);
      expect(width).toBeCloseTo(ICON_BUTTON_SIDE_PX, BOX_PRECISION_DIGITS);
      expect(height).toBeCloseTo(ICON_BUTTON_SIDE_PX, BOX_PRECISION_DIGITS);
    }
  });

  test.describe('on the narrowest phone', () => {
    test.use({ viewport: NARROWEST_VIEWPORT });

    test('keeps the header inside the screen, with the mark of the logo alone', async ({
      page,
    }) => {
      await page.goto(UNKNOWN_PATH_SAMPLE);

      const header = page.getByRole('banner');
      const signIn = await readBox(header.getByRole('link', { name: SIGN_IN_LINK_NAMES.phone }));
      expect(signIn.x + signIn.width).toBeLessThanOrEqual(NARROWEST_VIEWPORT.width);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
        NARROWEST_VIEWPORT.width
      );
      await expect(header.getByRole('link', { name: LOGO_LINK_NAME })).toBeVisible();
      await expect(header.locator('.header-logo__word')).toBeHidden();
    });
  });

  test.describe('on the phone of the mobile artboards', () => {
    test.use({ viewport: ARTBOARD_PHONE_VIEWPORT });

    test('shows the word of the logo beside the mark, and « Connexion »', async ({ page }) => {
      await page.goto(UNKNOWN_PATH_SAMPLE);

      const header = page.getByRole('banner');
      await expect(header.locator('.header-logo__word')).toBeVisible();
      const signIn = await readBox(header.getByRole('link', { name: SIGN_IN_LINK_NAMES.phone }));
      expect(signIn.x + signIn.width).toBeLessThanOrEqual(ARTBOARD_PHONE_VIEWPORT.width);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
        ARTBOARD_PHONE_VIEWPORT.width
      );
    });
  });
});

test.describe('when the screen changes', () => {
  test('opens the screen of a link at its top, and the back button returns to the spot left', async ({
    page,
  }) => {
    await page.goto(ROUTE_PATHS.home);
    const link = page.getByRole('main').getByRole('link', { name: COMPUTER_LINK_NAME });
    await expect(link).toBeVisible();
    // The fonts change the height of the home: its bottom is only known once they are loaded.
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    const bottom = await readScrollY(page);
    expect(bottom).toBeGreaterThan(0);
    expect(bottom).toBeCloseTo(await readMaxScrollY(page), 0);

    await link.click();

    await expect(page).toHaveURL(new RegExp(`${ROUTE_PATHS.computerSettings}$`));
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      COMPUTER_SETTINGS_TEXTS.heading
    );
    await expect.poll(() => readScrollY(page)).toBe(0);

    await page.goBack();

    await expect(page).toHaveURL(SITE_URL);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(HERO_TITLE);
    await expect.poll(() => readScrollY(page)).toBeCloseTo(bottom, 0);
  });

  test('opens an address of a section on that section', async ({ page }) => {
    await page.goto(`${ROUTE_PATHS.privacy}#${COOKIES_SECTION.id}`);

    await expect(
      page.getByRole('heading', { level: 2, name: COOKIES_SECTION.title })
    ).toBeInViewport();
    await expect(page.getByRole('heading', { level: 1 })).not.toBeInViewport();
  });

  test('keeps that section in view once the fonts arrive after the screen', async ({ page }) => {
    let releaseFonts = () => {};
    const fontsHeld = new Promise((resolve) => {
      releaseFonts = resolve;
    });
    await page.route(FONT_FILES, async (route) => {
      await fontsHeld;
      await route.continue();
    });
    const heading = page.getByRole('heading', { level: 2, name: COOKIES_SECTION.title });

    // Firefox holds the load event until the fonts of the page arrive.
    await page.goto(`${ROUTE_PATHS.privacy}#${COOKIES_SECTION.id}`, {
      waitUntil: 'domcontentloaded',
    });
    await expect(heading).toBeInViewport();
    releaseFonts();
    await page.evaluate(() => document.fonts.ready);

    await expect(heading).toBeInViewport();
    await expect(page.getByRole('heading', { level: 1 })).not.toBeInViewport();
  });
});
