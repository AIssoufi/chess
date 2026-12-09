import { COMPUTER_SETTINGS_TEXTS } from '../apps/web/src/routes/ComputerSettings/constants.js';
import { ROUTE_PATHS, SIGN_UP_PATH } from '../apps/web/src/routes/constants.js';
import { HERO_TITLE } from '../apps/web/src/routes/Home/HomeHero/constants.js';
import { HERO_BOARD_LABEL } from '../apps/web/src/routes/Home/HomeHero/HeroBoard/constants.js';
import { SIGN_IN_TEXTS } from '../apps/web/src/routes/SignIn/constants.js';
import { expect, test } from './helpers/fixtures.js';
import { SITE_URL } from './helpers/server/constants.js';

/**
 * Each action of the home of a visitor, in the order of the page, with the path it opens and the
 * heading of that screen: the games, and the sign-up of the accounts (#301, #439).
 */
const HOME_ACTIONS = Object.freeze([
  { name: 'Jouer maintenant', path: ROUTE_PATHS.localGame, title: 'Partie locale' },
  { name: 'Créer un compte', path: SIGN_UP_PATH, title: SIGN_IN_TEXTS.heading },
  { name: 'Lancer une partie locale', path: ROUTE_PATHS.localGame, title: 'Partie locale' },
  {
    name: 'Défier l’ordinateur',
    path: ROUTE_PATHS.computerSettings,
    title: COMPUTER_SETTINGS_TEXTS.heading,
  },
  { name: 'Créer un compte gratuit', path: SIGN_UP_PATH, title: SIGN_IN_TEXTS.heading },
]);

/**
 * The texts of the actions that need the server of online play, which the home leaves out until
 * phase 4, as the designer decided in #301, and the mention of the former disabled buttons.
 */
const LATER_ACTION_TEXTS = Object.freeze(['Ouvrir le salon', 'Trouver un adversaire', 'bientôt']);

/** The sections of the home of a visitor until phase 4: the ways to play, then the progress. */
const HOME_SECTIONS = Object.freeze([
  'Choisissez votre façon de jouer',
  'Suivez votre progression',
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

/** A text of the phone layout only, the short text of the card of the game against the computer. */
const NARROW_ONLY_TEXT = 'Du débutant au grand maître.';

/** The number of files, and of ranks, of the board. */
const BOARD_SIZE = 8;

/** The rounding that a browser may give the side of a square, in CSS pixels. */
const SQUARE_TOLERANCE_PX = 0.5;

/** The number of pieces of each side in the position of the board of the hero. */
const PIECES_PER_SIDE = 16;

/** The outline token of each side, which the Board component gives its pieces (#303). */
const PIECE_OUTLINE_TOKENS = Object.freeze({
  white: '--piece-white-outline',
  black: '--piece-black-outline',
});

/** The shadow token of every piece. */
const PIECE_SHADOW_TOKEN = '--shadow-piece';

/** The style and the width of the focus ring of the design system. */
const FOCUS_RING = Object.freeze({ style: 'solid', width: '2px' });

/** The stops of the home in the tab order: its links, one per action. */
const HOME_TAB_STOPS = Object.freeze(HOME_ACTIONS.map(({ name }) => name));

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
  return getHeroBoard(page).evaluate((board) => {
    const toSize = (element) => {
      const { width, height } = element.getBoundingClientRect();
      return { width, height };
    };
    return { board: toSize(board), squares: [...board.children].map(toSize) };
  });
}

/**
 * Finds the board of the hero, a picture named after its position.
 *
 * @param {import('@playwright/test').Page} page The page.
 * @returns {import('@playwright/test').Locator} The board.
 */
function getHeroBoard(page) {
  return page.getByRole('img', { name: HERO_BOARD_LABEL, exact: true });
}

/**
 * Reads the outline and the shadow of the pieces of each side of the board of the hero, and those
 * that the tokens give, as `getComputedStyle` writes them, which differs between browsers.
 *
 * @param {import('@playwright/test').Page} page The page.
 * @returns {Promise<{ pieces: Record<string, object[]>, tokens: Record<string, object> }>} The
 *   styles of the pieces and of the tokens, by side.
 */
function readPieceStyles(page) {
  const tokens = { outlines: PIECE_OUTLINE_TOKENS, shadow: PIECE_SHADOW_TOKEN };
  return getHeroBoard(page).evaluate((board, { outlines, shadow }) => {
    const toStyle = (element) => {
      const { webkitTextStrokeWidth, webkitTextStrokeColor, textShadow } =
        getComputedStyle(element);
      return { strokeWidth: webkitTextStrokeWidth, strokeColor: webkitTextStrokeColor, textShadow };
    };
    const probe = document.createElement('span');
    document.body.append(probe);
    const readTokens = (outline) => {
      probe.style.webkitTextStroke = `var(${outline})`;
      probe.style.textShadow = `var(${shadow})`;
      return toStyle(probe);
    };
    const sides = Object.keys(outlines);
    const result = {
      pieces: Object.fromEntries(
        sides.map((side) => [side, [...board.querySelectorAll(`.ec-piece--${side}`)].map(toStyle)])
      ),
      tokens: Object.fromEntries(sides.map((side) => [side, readTokens(outlines[side])])),
    };
    probe.remove();
    return result;
  }, tokens);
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

test.beforeEach(async ({ page }) => {
  await page.goto(ROUTE_PATHS.home);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(HERO_TITLE);
});

test('keeps "Jeu d\'échecs" in the title of the page, which the uptime monitor checks', async ({
  page,
}) => {
  await expect(page).toHaveTitle(/Jeu d'échecs/);
});

for (const { name, path, title } of HOME_ACTIONS) {
  test(`opens ${path} with "${name}"`, async ({ page }) => {
    await page.getByRole('main').getByRole('link', { name, exact: true }).click();

    await expect(page).toHaveURL(new URL(path, SITE_URL).href);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
  });
}

test('shows a visitor the offers of an account, and leaves out what needs online play', async ({
  page,
}) => {
  const main = page.getByRole('main');

  await expect(main.getByRole('heading', { level: 2 })).toHaveText(HOME_SECTIONS);
  await expect(main.getByRole('button')).toHaveCount(0);
  await expect(main.getByRole('link')).toHaveText(HOME_ACTIONS.map(({ name }) => name));
  for (const text of LATER_ACTION_TEXTS) {
    await expect(main.getByText(text)).toHaveCount(0);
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

test('outlines the pieces of each side and casts their shadow, after the tokens', async ({
  page,
}) => {
  const { pieces, tokens } = await readPieceStyles(page);

  for (const [side, styles] of Object.entries(pieces)) {
    expect(styles, side).toHaveLength(PIECES_PER_SIDE);
    expect(tokens[side].strokeWidth, side).not.toBe('0px');
    expect(tokens[side].textShadow, side).not.toBe('none');
    for (const style of styles) {
      expect(style, side).toEqual(tokens[side]);
    }
  }
  expect(tokens.white.strokeWidth).not.toBe(tokens.black.strokeWidth);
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
      // Exact: the wide text of the card ends with the same words.
      await expect(page.getByText(NARROW_ONLY_TEXT, { exact: true })).toBeVisible({
        visible: isNarrow,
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
});
