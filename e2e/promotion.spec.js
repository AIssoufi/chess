import { SAVED_GAME_KEY } from '../apps/web/src/game/saved-game/constants.js';
import { serializeSavedGame } from '../apps/web/src/game/saved-game/utils.js';
import { BEFORE_PROMOTION } from '../apps/web/src/game/test-utils.js';
import { ROUTE_PATHS } from '../apps/web/src/routes/constants.js';
import { expectOutlineOfWhitePiece } from './helpers/board/utils.js';
import { expect, test } from './helpers/fixtures.js';
import { getBoardSquare, isPhoneLayout, playBoardMoves } from './helpers/game-screen/utils.js';
import { DEVICE_THEMES } from './helpers/web/constants.js';
import { expectBrassFocusRing } from './helpers/web/utils.js';

/** The move of the pawn of b7 to its last rank, after `BEFORE_PROMOTION`: it takes on a8. */
const PROMOTING_MOVE = Object.freeze({ from: 'b7', to: 'a8' });

/** The pieces of the promotion choice, in the order of the choice and of Tab. */
const PIECE_NAMES = Object.freeze(['Dame', 'Tour', 'Fou', 'Cavalier']);

/** Tab goes through the four pieces, then back to the first. */
const TAB_ORDER = Object.freeze([...PIECE_NAMES.slice(1), PIECE_NAMES[0]]);

/** Shift+Tab goes through the four pieces backward, from the first to the last. */
const SHIFT_TAB_ORDER = Object.freeze([...PIECE_NAMES].reverse());

/**
 * The size of the pieces of the choice, in CSS pixels, by where it shows (#528): in a window over
 * the board, over a board of 400 px or less, or in the sheet of a phone held upright.
 */
const GLYPH_SIZES_PX = Object.freeze({ window: 52, smallBoardWindow: 40, sheet: 46 });

/** A phone held sideways, whose board is 400 px wide at most and takes the window, not the sheet. */
const SIDEWAYS_PHONE_VIEWPORT = Object.freeze({ width: 844, height: 390 });

/**
 * Presses a key a few times and reads the name of the element that has the focus after each press.
 *
 * @param {object} params
 * @param {import('@playwright/test').Page} params.page The page of the game.
 * @param {string} params.key The key, such as `Tab` or `Shift+Tab`.
 * @param {number} params.count How many times to press it.
 * @returns {Promise<string[]>} The accessible name, or the text, of each focused element.
 */
async function readFocusOrder({ page, key, count }) {
  const names = [];
  for (let presses = 0; presses < count; presses += 1) {
    await page.keyboard.press(key);
    names.push(
      await page.evaluate(
        () =>
          document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.textContent
      )
    );
  }
  return names;
}

/**
 * Checks the size of the four white pieces of the choice, and that their outline goes under their
 * fill or over it as that size asks.
 *
 * @param {object} params
 * @param {import('@playwright/test').Page} params.page The page of the game.
 * @param {number} params.size The expected size of each piece, in CSS pixels.
 */
async function expectWhitePieces({ page, size }) {
  const choice = page.getByRole('dialog', { name: 'Promouvoir le pion en' });
  for (const name of PIECE_NAMES) {
    const button = choice.getByRole('button', { name, exact: true });
    const glyph = button.locator('.promotion-pieces__glyph--white');
    expect(await expectOutlineOfWhitePiece(glyph), name).toBe(size);
  }
}

test.beforeEach(async ({ page }) => {
  await page.goto(ROUTE_PATHS.localGame);
  await page.evaluate(
    ([key, value]) => localStorage.setItem(key, value),
    [SAVED_GAME_KEY, serializeSavedGame({ moves: [...BEFORE_PROMOTION] })]
  );
  await page.reload();
  await playBoardMoves({ page, moves: [PROMOTING_MOVE] });
  await expect(page.getByRole('dialog', { name: 'Promouvoir le pion en' })).toBeVisible();
});

test('shows the whole promotion choice within the window', async ({ page }) => {
  const choice = page.getByRole('dialog', { name: 'Promouvoir le pion en' });

  for (const name of PIECE_NAMES) {
    await expect(choice.getByRole('button', { name, exact: true })).toBeInViewport({ ratio: 1 });
  }
});

test('draws large pieces, with their outline over their fill (#528)', async ({ page }) => {
  const isPhone = await isPhoneLayout(page);

  await expectWhitePieces({ page, size: isPhone ? GLYPH_SIZES_PX.sheet : GLYPH_SIZES_PX.window });
});

test.describe('on a phone held sideways', () => {
  test.use({ viewport: SIDEWAYS_PHONE_VIEWPORT });

  test('draws small pieces, with their outline under their fill (#528)', async ({ page }) => {
    await expectWhitePieces({ page, size: GLYPH_SIZES_PX.smallBoardWindow });
  });
});

test.describe('with a keyboard', () => {
  test.skip(({ hasTouch }) => hasTouch, 'a touch screen has no keyboard to move the focus with');

  test('keeps Tab on the four pieces of the promotion choice', async ({ page }) => {
    const order = await readFocusOrder({ page, key: 'Tab', count: TAB_ORDER.length });

    expect(order).toEqual(TAB_ORDER);
  });

  test('keeps Shift+Tab on the four pieces of the promotion choice', async ({ page }) => {
    const order = await readFocusOrder({ page, key: 'Shift+Tab', count: SHIFT_TAB_ORDER.length });

    expect(order).toEqual(SHIFT_TAB_ORDER);
  });

  for (const { colorScheme, theme } of DEVICE_THEMES) {
    test.describe(`in the ${theme} theme`, () => {
      test.use({ colorScheme });

      test('rings each piece of the promotion choice in brass ink', async ({ page }) => {
        for (const name of TAB_ORDER) {
          await page.keyboard.press('Tab');

          await expect(page.getByRole('button', { name, exact: true })).toBeFocused();
          await expectBrassFocusRing(page);
        }
      });
    });
  }

  test('brings the focus back to the board after a choice made with the keyboard', async ({
    page,
  }) => {
    await page.keyboard.press('Enter');

    await expect(page.getByRole('dialog', { name: 'Promouvoir le pion en' })).toBeHidden();
    const promotionSquare = getBoardSquare({ page, square: PROMOTING_MOVE.to });
    await expect(promotionSquare).toHaveAccessibleName('a8, dame blanche');
    await expect(promotionSquare).toBeFocused();
  });
});
