import { ROUTE_PATHS } from '../../apps/web/src/routes/constants.js';
import { HERO_TITLE } from '../../apps/web/src/routes/Home/HomeHero/constants.js';
import { expect, test } from '../helpers/fixtures.js';
import { WEB_BASE_URL } from '../helpers/web/constants.js';

/** Each action of phase 2 of the home, with the path it opens and the heading of that screen. */
const PHASE_2_ACTIONS = Object.freeze([
  { name: 'Jouer maintenant', path: ROUTE_PATHS.localGame, title: 'Partie locale' },
  { name: 'Lancer une partie locale', path: ROUTE_PATHS.localGame, title: 'Partie locale' },
  {
    name: 'Défier l’ordinateur',
    path: ROUTE_PATHS.computerSettings,
    title: "Réglages contre l'ordinateur",
  },
]);

/** The actions that need an account or the server, which wait for phases 3 and 4. */
const LATER_ACTIONS = Object.freeze([
  'Créer un compte (bientôt)',
  'Ouvrir le salon (bientôt)',
  'Trouver un adversaire (bientôt)',
  'Créer un compte gratuit (bientôt)',
]);

/**
 * The widths of the artboards, "Accueil" and "Mobile accueil", the narrowest phone, and the
 * widths on each side of 720 px, where the home switches to its phone layout.
 */
const LAYOUT_VIEWPORTS = Object.freeze([
  { width: 1440, height: 900, isNarrow: false },
  { width: 720, height: 900, isNarrow: false },
  { width: 719, height: 900, isNarrow: true },
  { width: 390, height: 844, isNarrow: true },
  { width: 320, height: 568, isNarrow: true },
]);

/** A text of the wide layout only, the line on the rules under the main actions. */
const WIDE_ONLY_TEXT = 'Roque, prise en passant, promotion, pat et nulles';

/** A text of the phone layout only, the short lead of "Mobile accueil". */
const NARROW_ONLY_TEXT = 'Sur le même écran, avec un ami par lien';

/** The number of files, and of ranks, of the board. */
const BOARD_SIZE = 8;

/** The rounding that a browser may give the side of a square, in CSS pixels. */
const SQUARE_TOLERANCE_PX = 0.5;

/** The style and the width of the focus ring of the design system. */
const FOCUS_RING = Object.freeze({ style: 'solid', width: '2px' });

/**
 * The stops of the home in the tab order: its links, then the chosen time control, the only stop
 * of its group. The disabled buttons take no focus.
 */
const HOME_TAB_STOPS = Object.freeze([
  'Jouer maintenant',
  'Lancer une partie locale',
  'Défier l’ordinateur',
  '3+2 Blitz',
]);

/** Presses of the key that moves the focus, enough to go past every stop of the page. */
const MAX_TAB_PRESSES = 16;

/**
 * The key that moves the focus to the next element of the page, links included: Safari, and so
 * WebKit, skips buttons and links on Tab alone, and reaches them on Option+Tab.
 */
const NEXT_ELEMENT_KEYS = Object.freeze({ webkit: 'Alt+Tab' });

/** The key that moves the focus to the next element in the other browsers. */
const DEFAULT_NEXT_ELEMENT_KEY = 'Tab';

/**
 * Reads the boxes of the squares of the board of the hero, and the box of the board.
 *
 * @param {import('@playwright/test').Page} page The page.
 * @returns {Promise<{ board: { width: number, height: number }, squares: { width: number,
 *   height: number }[] }>} The sizes, in CSS pixels.
 */
function readBoardBoxes(page) {
  return page.getByRole('img', { name: /^Échiquier/ }).evaluate((board) => {
    const toSize = (element) => {
      const { width, height } = element.getBoundingClientRect();
      return { width, height };
    };
    return { board: toSize(board), squares: [...board.children].map(toSize) };
  });
}

/**
 * Reads the outline of the element that has the focus, its text, and whether it belongs to the
 * main landmark of the screen.
 *
 * @param {import('@playwright/test').Page} page The page.
 * @returns {Promise<{ text: string, isInMain: boolean, outline: { style: string, width: string,
 *   color: string } }>} The focused element.
 */
function readFocusRing(page) {
  return page.evaluate(() => {
    const element = document.activeElement;
    const { outlineStyle, outlineWidth, outlineColor } = getComputedStyle(element);
    return {
      text: element.textContent,
      isInMain: element.closest('main') !== null,
      outline: { style: outlineStyle, width: outlineWidth, color: outlineColor },
    };
  });
}

/**
 * Reads the color of the focus ring of the theme, `--brass-ink`, as `getComputedStyle` writes a
 * color.
 *
 * @param {import('@playwright/test').Page} page The page.
 * @returns {Promise<string>} The color, such as `'rgb(227, 180, 72)'`.
 */
function readBrassInkColor(page) {
  return page.evaluate(() => {
    const probe = document.createElement('span');
    probe.style.color = 'var(--brass-ink)';
    document.body.append(probe);
    const { color } = getComputedStyle(probe);
    probe.remove();
    return color;
  });
}

test.use({ baseURL: WEB_BASE_URL, addPagePolicy: true });

test.beforeEach(async ({ page }) => {
  await page.goto(ROUTE_PATHS.home);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(HERO_TITLE);
});

test('keeps "Jeu d\'échecs" in the title of the page, which the uptime monitor checks', async ({
  page,
}) => {
  await expect(page).toHaveTitle(/Jeu d'échecs/);
});

for (const { name, path, title } of PHASE_2_ACTIONS) {
  test(`opens ${path} with "${name}"`, async ({ page }) => {
    await page.getByRole('link', { name }).click();

    await expect(page).toHaveURL(new URL(path, WEB_BASE_URL).href);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
  });
}

test('keeps the actions that need an account or the server disabled', async ({ page }) => {
  for (const name of LATER_ACTIONS) {
    await expect(page.getByRole('button', { name, exact: true })).toBeDisabled();
  }
});

test('draws the 64 squares of the board at one eighth of its side each', async ({ page }) => {
  const { board, squares } = await readBoardBoxes(page);

  expect(squares).toHaveLength(BOARD_SIZE * BOARD_SIZE);
  for (const square of squares) {
    expect(Math.abs(square.width - board.width / BOARD_SIZE)).toBeLessThanOrEqual(
      SQUARE_TOLERANCE_PX
    );
    expect(Math.abs(square.height - board.height / BOARD_SIZE)).toBeLessThanOrEqual(
      SQUARE_TOLERANCE_PX
    );
  }
});

for (const { width, height, isNarrow } of LAYOUT_VIEWPORTS) {
  test.describe(`at ${width}x${height}`, () => {
    test.use({ viewport: { width, height } });

    test('fits the width of the window, with no sideways scroll', async ({ page }) => {
      const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);

      expect(scrollWidth).toBeLessThanOrEqual(width);
    });

    test(`shows the ${isNarrow ? 'phone' : 'wide'} layout`, async ({ page }) => {
      await expect(page.getByText(WIDE_ONLY_TEXT)).toBeVisible({ visible: !isNarrow });
      await expect(page.getByText(NARROW_ONLY_TEXT)).toBeVisible({ visible: isNarrow });
      await expect(page.getByRole('group', { name: 'Aperçu du profil' })).toBeVisible({
        visible: !isNarrow,
      });
    });

    test('keeps the square board inside the window', async ({ page }) => {
      const { board } = await readBoardBoxes(page);

      expect(Math.abs(board.width - board.height)).toBeLessThanOrEqual(SQUARE_TOLERANCE_PX);
      expect(board.width).toBeLessThanOrEqual(width);
    });
  });
}

test.describe('with a keyboard', () => {
  test.beforeEach(({ hasTouch }) => {
    test.skip(hasTouch, 'a touch screen has no keyboard to move the focus with');
  });

  test('rings each stop of the home in brass-ink when the focus reaches it', async ({
    page,
    browserName,
  }) => {
    const brassInk = await readBrassInkColor(page);
    const nextKey = NEXT_ELEMENT_KEYS[browserName] ?? DEFAULT_NEXT_ELEMENT_KEY;
    const stops = [];

    // The stops of the header come first: they are skipped.
    // The focus leaves the page after its last stop, then comes back to the first one.
    for (let press = 0; press < MAX_TAB_PRESSES; press += 1) {
      await page.keyboard.press(nextKey);
      const stop = await readFocusRing(page);
      const isStopSeen = stops.some(({ text }) => text === stop.text);
      if (isStopSeen) break;
      if (stop.isInMain) stops.push(stop);
    }

    expect(stops.map(({ text }) => text)).toEqual(HOME_TAB_STOPS);
    for (const { text, outline } of stops) {
      expect(outline, text).toEqual({ color: brassInk, ...FOCUS_RING });
    }
  });

  test('chooses the time control with the arrows, and keeps one tab stop in the group', async ({
    page,
  }) => {
    const blitz = page.getByRole('radio', { name: '3+2 Blitz' });
    await blitz.focus();

    await page.keyboard.press('ArrowRight');

    const rapid = page.getByRole('radio', { name: '10+0 Rapide' });
    await expect(rapid).toBeFocused();
    await expect(rapid).toBeChecked();
    await expect(blitz).not.toBeChecked();

    await page.keyboard.press('End');
    await expect(page.getByRole('radio', { name: '∞ Sans limite' })).toBeChecked();

    await page.keyboard.press('Tab');
    await expect(page.getByRole('radio')).toHaveCount(5);
    await expect(page.getByRole('radio', { name: '1+0 Bullet' })).not.toBeFocused();
  });
});
