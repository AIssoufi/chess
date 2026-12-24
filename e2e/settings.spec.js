import {
  ACCOUNT_API_PATHS,
  ACCOUNT_METHODS,
  SIGNED_IN_STORAGE_KEY,
} from '../apps/web/src/account/constants.js';
import { ACCOUNT_ENTRY_TEXTS } from '../apps/web/src/App/AppShell/AppHeader/AccountEntry/constants.js';
import { THEME_TOGGLE_LABELS } from '../apps/web/src/App/AppShell/AppHeader/ThemeToggle/constants.js';
import { MOTION_ATTRIBUTE, MOTIONS } from '../apps/web/src/design-system/motion/constants.js';
import {
  THEME_ATTRIBUTE,
  THEME_STORAGE_KEY,
  THEMES,
} from '../apps/web/src/design-system/theme/constants.js';
import { SAVED_GAME_KEY } from '../apps/web/src/game/saved-game/constants.js';
import { serializeSavedGame } from '../apps/web/src/game/saved-game/utils.js';
import { BEFORE_PROMOTION } from '../apps/web/src/game/test-utils.js';
import { ROUTE_PATHS, SCREEN_NAMES } from '../apps/web/src/routes/constants.js';
import {
  FORCED_REDUCED_MOTION_HINT,
  SECTIONS_NAV_LABEL,
  SETTINGS_SECTIONS,
  SETTINGS_TOASTS,
  SWITCH_TEXTS,
} from '../apps/web/src/routes/Settings/constants.js';
import { SETTINGS_STORAGE_KEY } from '../apps/web/src/settings/constants.js';
import { HEADER_SIGN_IN_NAME, MENU_BUTTON_NAME } from './helpers/account/constants.js';
import { answerAccountApi } from './helpers/account/utils.js';
import { AA_NON_TEXT_CONTRAST_RATIO } from './helpers/contrast/constants.js';
import { getWorstContrast } from './helpers/contrast/utils.js';
import { expect, test } from './helpers/fixtures.js';
import { FOCUS_RING } from './helpers/web/constants.js';
import { getNextElementKey, readBox, readFocusedElement } from './helpers/web/utils.js';

/** The scholar's mate, whose last move takes a pawn, checks and ends the game. */
const SCHOLARS_MATE = Object.freeze([
  ['e2', 'e4'],
  ['e7', 'e5'],
  ['f1', 'c4'],
  ['b8', 'c6'],
  ['d1', 'h5'],
  ['g8', 'f6'],
  ['h5', 'f7'],
]);

/** The widths of the layout checks: wide screens, both sides of each breakpoint, and phones. */
const LAYOUT_VIEWPORTS = Object.freeze([
  { width: 1440, height: 900 },
  { width: 960, height: 800 },
  { width: 959, height: 800 },
  { width: 720, height: 800 },
  { width: 719, height: 800 },
  { width: 390, height: 844 },
  { width: 320, height: 568 },
]);

/**
 * Where the toast shows, after the sheet of the design system (deviation #340): 24 px from the
 * bottom right corner of a wide screen, and 16 px from the top and the sides of a phone.
 */
const TOAST_PLACES = Object.freeze([
  {
    viewport: { width: 1440, height: 900 },
    place: { name: 'at the bottom right', gaps: { right: 24, bottom: 24 } },
  },
  {
    viewport: { width: 720, height: 800 },
    place: { name: 'at the bottom right', gaps: { right: 24, bottom: 24 } },
  },
  {
    viewport: { width: 719, height: 800 },
    place: { name: 'across the top', gaps: { top: 16, right: 16 } },
  },
  {
    viewport: { width: 320, height: 568 },
    place: { name: 'across the top', gaps: { top: 16, right: 16 } },
  },
]);

/** The narrowest width where the navigation of the sections stands beside them. */
const NAV_MIN_WIDTH_PX = 960;

/** The window of the keyboard checks, wide enough for the navigation of the sections. */
const WIDE_VIEWPORT = Object.freeze({ width: 1440, height: 900 });

/**
 * The CSS properties that move an element on screen, which reduced motion turns into fades: the
 * transforms, the offsets of a positioned element and its margins.
 */
const MOTION_PROPERTY_PATTERN =
  /^(transform|translate|rotate|scale|top|right|bottom|left|inset|margin)/;

/** The label of the link of the header to the settings, the name of their screen. */
const SETTINGS_LINK_NAME = SCREEN_NAMES.settings;

/** The label of the option of the game panel that the settings share (deviation #342). */
const PANEL_FLIP_OPTION_NAME = 'Retourner le plateau à chaque tour';

/**
 * Presses an element as a player of the running project would: a tap on a touch screen, a click
 * elsewhere.
 *
 * @param {import('@playwright/test').Locator} locator The element to press.
 * @returns {Promise<void>} Resolves once the element is pressed.
 */
function press(locator) {
  const isTouchProject = Boolean(test.info().project.use.hasTouch);
  return isTouchProject ? locator.tap() : locator.click();
}

/**
 * Finds the switch of a setting on the settings screen.
 *
 * @param {object} params
 * @param {import('@playwright/test').Page} params.page The page.
 * @param {string} params.key The setting, a key of `SWITCH_TEXTS`.
 * @returns {import('@playwright/test').Locator} Its switch.
 */
function getSwitch({ page, key }) {
  return page.getByRole('switch', { name: SWITCH_TEXTS[key].label, exact: true });
}

/**
 * Finds a tile of the theme.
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
 * Finds a square of the board.
 *
 * @param {object} params
 * @param {import('@playwright/test').Page} params.page The page of the game.
 * @param {string} params.square The square, from `a1` to `h8`.
 * @returns {import('@playwright/test').Locator} The button of the square.
 */
function getSquare({ page, square }) {
  return page.locator(`[data-square="${square}"]`);
}

/**
 * Plays moves by pressing the square of each piece, then its destination.
 *
 * @param {object} params
 * @param {import('@playwright/test').Page} params.page The page of the game.
 * @param {readonly (readonly [string, string])[]} params.moves The moves, each as its two squares.
 */
async function playMoves({ page, moves }) {
  for (const [from, to] of moves) {
    await press(getSquare({ page, square: from }));
    await press(getSquare({ page, square: to }));
  }
}

/**
 * Turns a setting of the settings screen over and waits for the toast that confirms it.
 *
 * @param {object} params
 * @param {import('@playwright/test').Page} params.page The page, on the settings screen.
 * @param {string} params.key The setting, a key of `SWITCH_TEXTS`.
 */
async function turnOver({ page, key }) {
  const toggle = getSwitch({ page, key });
  const wasChecked = (await toggle.getAttribute('aria-checked')) === 'true';
  await press(toggle);
  await expect(toggle).toHaveAttribute('aria-checked', String(!wasChecked));
  await expect(page.getByRole('status')).toHaveText(SETTINGS_TOASTS.saved.message);
}

/**
 * Starts recording what the animations of the page move: the properties of the keyframes of each
 * animation that a script starts, of each CSS animation and of each CSS transition.
 *
 * @param {import('@playwright/test').Page} page The page.
 */
function recordAnimatedProperties(page) {
  return page.evaluate(() => {
    const properties = new Set();
    window.readAnimatedProperties = () => [...properties];
    const addKeyframes = (keyframes) => {
      for (const keyframe of keyframes) {
        for (const property of Object.keys(keyframe)) properties.add(property);
      }
    };
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (keyframes, options) {
      const animation = animate.call(this, keyframes, options);
      addKeyframes(animation.effect.getKeyframes());
      return animation;
    };
    document.addEventListener('animationstart', (event) => {
      for (const animation of event.target.getAnimations()) {
        if (animation.animationName === event.animationName) {
          addKeyframes(animation.effect.getKeyframes());
        }
      }
    });
    document.addEventListener('transitionrun', (event) => properties.add(event.propertyName));
  });
}

/**
 * Reads the properties that the animations of the page moved since the recording started, the
 * timing fields of the keyframes left out.
 *
 * @param {import('@playwright/test').Page} page The page.
 * @returns {Promise<string[]>} The properties.
 */
async function readAnimatedProperties(page) {
  const properties = await page.evaluate(() => window.readAnimatedProperties());
  const timingFields = ['offset', 'computedOffset', 'easing', 'composite'];
  return properties.filter((property) => !timingFields.includes(property));
}

/**
 * Plays the scholar's mate on the local game while recording its animations, and gives what they
 * moved.
 *
 * @param {import('@playwright/test').Page} page The page.
 * @returns {Promise<string[]>} The properties that the animations moved.
 */
async function playRecordedMate(page) {
  await page.goto(ROUTE_PATHS.localGame);
  await recordAnimatedProperties(page);
  await playMoves({ page, moves: SCHOLARS_MATE });
  await expect(page.getByRole('region', { name: 'Les blancs gagnent' })).toBeVisible();
  return readAnimatedProperties(page);
}

test('opens from the gear of the header, marked as the current page', async ({ page }) => {
  await page.goto(ROUTE_PATHS.home);

  const gear = page.getByRole('banner').getByRole('link', { name: SETTINGS_LINK_NAME });
  await press(gear);

  await expect(page).toHaveURL(new RegExp(`${ROUTE_PATHS.settings}$`));
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(SCREEN_NAMES.settings);
  await expect(gear).toHaveAttribute('aria-current', 'page');
  await expect(page).toHaveTitle(/^Paramètres · Jeu d'échecs$/);
});

test.describe('the theme', () => {
  test.use({ colorScheme: 'dark' });

  test('applies at once, survives a reload and stays in step with the header', async ({ page }) => {
    await page.goto(ROUTE_PATHS.settings);
    await expect(getThemeTile({ page, name: 'Système' })).toHaveAttribute('aria-checked', 'true');

    await press(getThemeTile({ page, name: 'Clair' }));

    await expect(page.locator('html')).toHaveAttribute(THEME_ATTRIBUTE, THEMES.light);
    await expect(page.getByRole('status')).toHaveText(SETTINGS_TOASTS.saved.message);
    const header = page.getByRole('banner');
    await expect(header.getByRole('button', { name: THEME_TOGGLE_LABELS.light })).toBeVisible();

    await page.reload();
    await expect(page.locator('html')).toHaveAttribute(THEME_ATTRIBUTE, THEMES.light);
    await expect(getThemeTile({ page, name: 'Clair' })).toHaveAttribute('aria-checked', 'true');

    await press(header.getByRole('button', { name: THEME_TOGGLE_LABELS.light }));
    await expect(getThemeTile({ page, name: 'Sombre' })).toHaveAttribute('aria-checked', 'true');
    await expect(page.locator('html')).toHaveAttribute(THEME_ATTRIBUTE, THEMES.dark);
  });

  test('follows the device under « Système », and forgets the theme kept', async ({ page }) => {
    await page.goto(ROUTE_PATHS.settings);
    await press(getThemeTile({ page, name: 'Sombre' }));
    await expect(page.getByRole('status')).toHaveText(SETTINGS_TOASTS.saved.message);

    await press(getThemeTile({ page, name: 'Système' }));
    await page.emulateMedia({ colorScheme: 'light' });

    await expect(page.locator('html')).toHaveAttribute(THEME_ATTRIBUTE, THEMES.light);
    expect(await page.evaluate((key) => localStorage.getItem(key), THEME_STORAGE_KEY)).toBeNull();
  });

  test('chooses its tile with the arrows of the keyboard', async ({ page }) => {
    test.skip(Boolean(test.info().project.use.hasTouch), 'a touch screen has no keyboard');
    await page.goto(ROUTE_PATHS.settings);
    await getThemeTile({ page, name: 'Système' }).focus();

    await page.keyboard.press('ArrowRight');

    await expect(getThemeTile({ page, name: 'Sombre' })).toBeFocused();
    await expect(getThemeTile({ page, name: 'Sombre' })).toHaveAttribute('aria-checked', 'true');
    await expect(page.locator('html')).toHaveAttribute(THEME_ATTRIBUTE, THEMES.dark);
  });
});

test.describe('the board settings', () => {
  test('hide the coordinates and the possible moves, and survive a reload', async ({ page }) => {
    await page.goto(ROUTE_PATHS.settings);

    await turnOver({ page, key: 'showsCoordinates' });
    await turnOver({ page, key: 'showsLegalMoves' });
    await page.reload();
    await expect(getSwitch({ page, key: 'showsCoordinates' })).toHaveAttribute(
      'aria-checked',
      'false'
    );
    await expect(getSwitch({ page, key: 'showsLegalMoves' })).toHaveAttribute(
      'aria-checked',
      'false'
    );

    await page.goto(ROUTE_PATHS.localGame);
    await press(getSquare({ page, square: 'g1' }));
    await expect(getSquare({ page, square: 'g1' })).toHaveAccessibleName(/sélection/);
    await expect(page.locator('.board__coordinate')).toHaveCount(0);
    await expect(page.locator('.board__hint')).toHaveCount(0);
  });

  test('show the coordinates and the possible moves by default', async ({ page }) => {
    await page.goto(ROUTE_PATHS.localGame);
    await press(getSquare({ page, square: 'g1' }));

    await expect(page.locator('.board__coordinate')).toHaveCount(16);
    await expect(page.locator('.board__hint')).toHaveCount(2);
  });

  test('promote a pawn to a queen at once with the automatic promotion', async ({ page }) => {
    await page.goto(ROUTE_PATHS.settings);
    await turnOver({ page, key: 'autoQueen' });
    await page.evaluate(
      ([key, value]) => localStorage.setItem(key, value),
      [SAVED_GAME_KEY, serializeSavedGame({ moves: [...BEFORE_PROMOTION] })]
    );

    await page.goto(ROUTE_PATHS.localGame);
    await playMoves({ page, moves: [['b7', 'a8']] });

    await expect(getSquare({ page, square: 'a8' })).toHaveAccessibleName('a8, dame blanche');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(getSquare({ page, square: 'b7' })).toHaveAccessibleName('b7, vide');
  });

  test('turn the board to the side to play in a local game, as its panel does', async ({
    page,
  }) => {
    await page.goto(ROUTE_PATHS.settings);
    await turnOver({ page, key: 'flipsBoardInLocalGame' });

    await page.goto(ROUTE_PATHS.localGame);
    await expect(page.getByRole('switch', { name: PANEL_FLIP_OPTION_NAME })).toHaveAttribute(
      'aria-checked',
      'true'
    );
    await playMoves({ page, moves: SCHOLARS_MATE.slice(0, 1) });

    await expect(page.getByRole('gridcell').first()).toHaveAttribute('data-square', 'h1');
  });
});

test.describe('« Réduire les animations »', () => {
  test.use({ reducedMotion: 'no-preference' });

  test('turns the move, the capture, the check and the end into fades', async ({ page }) => {
    await page.goto(ROUTE_PATHS.settings);
    await turnOver({ page, key: 'reducesMotion' });
    await expect(page.locator('html')).toHaveAttribute(MOTION_ATTRIBUTE, MOTIONS.reduced);

    const properties = await playRecordedMate(page);

    expect(properties).toContain('opacity');
    expect(properties.filter((property) => MOTION_PROPERTY_PATTERN.test(property))).toEqual([]);
  });

  test('leaves the pieces moving while it is off', async ({ page }) => {
    const properties = await playRecordedMate(page);

    expect(properties).toContain('transform');
  });

  test.describe('on a device that asks for reduced motion', () => {
    test.use({ reducedMotion: 'reduce' });

    test('stays on, cannot change and says why', async ({ page }) => {
      await page.goto(ROUTE_PATHS.settings);

      const toggle = getSwitch({ page, key: 'reducesMotion' });
      await expect(toggle).toHaveAttribute('aria-checked', 'true');
      await expect(toggle).toBeDisabled();
      await expect(toggle).toHaveAccessibleDescription(FORCED_REDUCED_MOTION_HINT);
      await expect(page.locator('html')).toHaveAttribute(MOTION_ATTRIBUTE, MOTIONS.reduced);
    });
  });
});

test('applies a setting but warns when the browser keeps nothing', async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('The quota has been exceeded.', 'QuotaExceededError');
    };
  });
  await page.goto(ROUTE_PATHS.settings);

  await press(getSwitch({ page, key: 'autoQueen' }));

  await expect(getSwitch({ page, key: 'autoQueen' })).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByRole('status')).toHaveText(SETTINGS_TOASTS.notSaved.message);
});

for (const { viewport, place } of TOAST_PLACES) {
  test.describe(`at ${viewport.width} px`, () => {
    test.use({ viewport });

    test(`shows the toast ${place.name}, inside the screen`, async ({ page }) => {
      await page.goto(ROUTE_PATHS.settings);

      await press(getSwitch({ page, key: 'autoQueen' }));

      const toast = await readBox(page.getByRole('status').locator('.ec-toast'));
      expect(toast.x).toBeGreaterThanOrEqual(0);
      expect(toast.x + toast.width).toBeLessThanOrEqual(viewport.width);
      const gaps = {
        top: toast.y,
        right: viewport.width - toast.x - toast.width,
        bottom: viewport.height - toast.y - toast.height,
      };
      for (const [side, gap] of Object.entries(place.gaps))
        expect(gaps[side], side).toBeCloseTo(gap, 0);
    });
  });
}

test('marks the section of the address in the navigation', async ({ page }) => {
  await page.setViewportSize(WIDE_VIEWPORT);
  await page.goto(ROUTE_PATHS.settings);
  const navigation = page.getByRole('navigation', { name: SECTIONS_NAV_LABEL });
  const [, , last] = SETTINGS_SECTIONS;

  await press(navigation.getByRole('link', { name: last.title }));

  await expect(page).toHaveURL(new RegExp(`#${last.id}$`));
  await expect(navigation.getByRole('link', { name: last.title })).toHaveAttribute(
    'aria-current',
    'true'
  );
  await expect(page.getByRole('region', { name: last.title })).toBeInViewport();
});

for (const viewport of LAYOUT_VIEWPORTS) {
  test.describe(`at ${viewport.width} px`, () => {
    test.use({ viewport });

    test('fits the screen, with the navigation of the sections beside them on a wide one', async ({
      page,
    }) => {
      await page.goto(ROUTE_PATHS.settings);

      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(viewport.width);
      const navigation = page.getByRole('navigation', { name: SECTIONS_NAV_LABEL });
      if (viewport.width < NAV_MIN_WIDTH_PX) {
        await expect(navigation).toBeHidden();
        return;
      }
      const nav = await readBox(navigation);
      const sections = await readBox(page.getByRole('region', { name: 'Apparence' }));
      expect(nav.x + nav.width).toBeLessThan(sections.x);
      expect(nav.y).toBeCloseTo(sections.y, 0);
    });
  });
}

test.describe('with the keyboard', () => {
  test.skip(({ hasTouch }) => hasTouch, 'a touch screen has no keyboard to move the focus with');
  test.use({ viewport: WIDE_VIEWPORT });

  for (const theme of Object.values(THEMES)) {
    test(`rings each control of the screen in the ${theme} theme`, async ({
      page,
      browserName,
    }) => {
      await page.emulateMedia({ colorScheme: theme });
      await page.goto(ROUTE_PATHS.settings);
      await expect(page.locator('html')).toHaveAttribute(THEME_ATTRIBUTE, theme);
      const nextKey = getNextElementKey(browserName);
      const navigation = page.getByRole('navigation', { name: SECTIONS_NAV_LABEL });
      const focusOrder = [
        ...SETTINGS_SECTIONS.map(({ title }) => navigation.getByRole('link', { name: title })),
        getThemeTile({ page, name: 'Système' }),
        ...Object.keys(SWITCH_TEXTS).map((key) => getSwitch({ page, key })),
        page.getByRole('main').getByRole('link', { name: SCREEN_NAMES.privacy }),
      ];
      await page
        .getByRole('banner')
        .getByRole('link', { name: ACCOUNT_ENTRY_TEXTS.signIn })
        .focus();

      for (const control of focusOrder) {
        await page.keyboard.press(nextKey);

        await expect(control).toBeFocused();
        const focused = await readFocusedElement(page);
        expect(focused.isFocusVisible).toBe(true);
        expect(focused.outlineStyle).toBe(FOCUS_RING.style);
        expect(focused.outlineWidth).toBe(FOCUS_RING.width);
        expect(focused.outlineColor).toBe(focused.brassInk);
        expect(
          getWorstContrast({ text: focused.outlineColor, layers: focused.layers })
        ).toBeGreaterThanOrEqual(AA_NON_TEXT_CONTRAST_RATIO);
      }
    });
  }
});

test.describe('a player signed in', () => {
  test.use({ colorScheme: 'dark', serviceWorkers: 'block' });

  test('finds the settings of the account, and gives it each change', async ({ page }) => {
    const settings = {
      theme: THEMES.light,
      showsCoordinates: false,
      showsLegalMoves: true,
      autoQueen: true,
      flipsBoardInLocalGame: false,
      reducesMotion: false,
    };
    const api = await answerAccountApi({ page, account: { settings }, isSignedIn: true });

    await page.goto(ROUTE_PATHS.settings);

    await expect(page.locator('html')).toHaveAttribute(THEME_ATTRIBUTE, THEMES.light);
    await expect(getThemeTile({ page, name: 'Clair' })).toHaveAttribute('aria-checked', 'true');
    await expect(getSwitch({ page, key: 'showsCoordinates' })).not.toBeChecked();
    await expect(getSwitch({ page, key: 'autoQueen' })).toBeChecked();

    await turnOver({ page, key: 'autoQueen' });
    await expect.poll(() => api.account.settings).toEqual({ ...settings, autoQueen: false });
  });

  test('gives the settings of the device to an account that keeps none', async ({ page }) => {
    const api = await answerAccountApi({ page });
    await page.goto(ROUTE_PATHS.settings);
    await turnOver({ page, key: 'showsCoordinates' });
    expect(api.requests).toEqual([]);

    api.isSignedIn = true;
    await page.evaluate((key) => localStorage.setItem(key, 'true'), SIGNED_IN_STORAGE_KEY);
    await page.reload();

    await expect.poll(() => api.account.settings).toMatchObject({ showsCoordinates: false });
    await expect(getSwitch({ page, key: 'showsCoordinates' })).not.toBeChecked();
  });

  test('gives the account what changed on a page opened without network, once it is back', async ({
    page,
  }) => {
    const api = await answerAccountApi({ page, account: { settings: {} }, isSignedIn: true });
    // The page itself needs the network of the test, and Firefox fires no `online` event when
    // Playwright gives the network back: the browser only says that it has none.
    await page.addInitScript(() => {
      let isOnline = false;
      Object.defineProperty(Navigator.prototype, 'onLine', { get: () => isOnline });
      window.addEventListener('online', () => (isOnline = true), { capture: true });
    });
    await page.goto(ROUTE_PATHS.settings);
    await turnOver({ page, key: 'autoQueen' });
    const header = page.getByRole('banner');
    const signInLink = header.getByRole('link', { name: HEADER_SIGN_IN_NAME });
    const menuButton = header.getByRole('button', { name: MENU_BUTTON_NAME });
    await expect(signInLink).toHaveCount(0);
    await expect(menuButton).toHaveCount(0);
    expect(api.requests).toEqual([]);

    await page.evaluate(() => window.dispatchEvent(new Event('online')));

    await expect(menuButton).toBeVisible();
    await expect.poll(() => api.account.settings).toMatchObject({ autoQueen: true });
    await expect(getSwitch({ page, key: 'autoQueen' })).toBeChecked();
  });

  test('gives the account the last change before it signs out', async ({ page }) => {
    const api = await answerAccountApi({ page, account: { settings: {} }, isSignedIn: true });
    await page.goto(ROUTE_PATHS.settings);
    await expect.poll(() => api.account.settings).toMatchObject({ autoQueen: false });
    let releaseChange;
    const isReleased = new Promise((resolve) => (releaseChange = resolve));
    await page.route(`**${ACCOUNT_API_PATHS.me}`, async (route) => {
      if (route.request().method() === ACCOUNT_METHODS.change) await isReleased;
      return route.fallback();
    });
    await turnOver({ page, key: 'autoQueen' });
    const header = page.getByRole('banner');
    await header.getByRole('button', { name: MENU_BUTTON_NAME }).click();

    await page.getByRole('menuitem', { name: ACCOUNT_ENTRY_TEXTS.signOut }).click();
    releaseChange();

    await expect(header.getByRole('link', { name: HEADER_SIGN_IN_NAME })).toBeVisible();
    expect(api.account.settings).toMatchObject({ autoQueen: true });
    const lastPaths = api.requests.slice(-2).map(({ path }) => path);
    expect(lastPaths).toEqual([ACCOUNT_API_PATHS.me, ACCOUNT_API_PATHS.signOut]);
  });
});

test('keeps the settings in one versioned entry, the theme apart', async ({ page }) => {
  await page.goto(ROUTE_PATHS.settings);
  await turnOver({ page, key: 'autoQueen' });

  const kept = await page.evaluate((key) => localStorage.getItem(key), SETTINGS_STORAGE_KEY);

  expect(JSON.parse(kept)).toEqual({
    version: 1,
    showsCoordinates: true,
    showsLegalMoves: true,
    autoQueen: true,
    flipsBoardInLocalGame: false,
    reducesMotion: false,
  });
});
