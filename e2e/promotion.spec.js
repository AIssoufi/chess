import { SAVED_GAME_KEY } from '../apps/web/src/game/saved-game/constants.js';
import { serializeSavedGame } from '../apps/web/src/game/saved-game/utils.js';
import { BEFORE_PROMOTION } from '../apps/web/src/game/test-utils.js';
import { ROUTE_PATHS } from '../apps/web/src/routes/constants.js';
import { expect, test } from './helpers/fixtures.js';
import { getBoardSquare, playBoardMoves } from './helpers/game-screen/utils.js';

/** The move of the pawn of b7 to its last rank, after `BEFORE_PROMOTION`: it takes on a8. */
const PROMOTING_MOVE = Object.freeze({ from: 'b7', to: 'a8' });

/** The pieces of the promotion choice, in the order of the choice and of Tab. */
const PIECE_NAMES = Object.freeze(['Dame', 'Tour', 'Fou', 'Cavalier']);

/** Tab goes through the four pieces, then back to the first. */
const TAB_ORDER = Object.freeze([...PIECE_NAMES.slice(1), PIECE_NAMES[0]]);

/** Shift+Tab goes through the four pieces backward, from the first to the last. */
const SHIFT_TAB_ORDER = Object.freeze([...PIECE_NAMES].reverse());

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
