import { COLORS, queen } from '@chess/rules';
import {
  BOARD_SQUARE_SELECTOR,
  CAPTURES_ID_SUFFIX,
  CHECK_CLASS,
  CONTROL_SELECTOR,
  CURRENT_PLAYER_CLASS,
  MOVE_LIST_SELECTOR,
  PIECE_SELECTOR,
} from '../app/js/rendering/constants.js';
import { SAVED_GAME_KEY } from '../app/js/saved-game/constants.js';
import {
  NEW_GAME_BUTTON_NAME,
  PROMOTION_MOVES,
  PROMOTION_SQUARE,
} from './helpers/board/constants.js';
import { getSquare, playMoves, press } from './helpers/board/utils.js';
import { expect, test } from './helpers/fixtures.js';

/**
 * `PROMOTION_MOVES` with the queen chosen for the pawn: four captures by white, the last one
 * promoting on h8 with check, and black to move.
 */
const PROMOTION_GAME_MOVES = Object.freeze([
  ...PROMOTION_MOVES.slice(0, -1),
  { ...PROMOTION_MOVES.at(-1), isPromotion: true },
]);

/** The answer of black to the check of the new queen: its knight goes back to g8. */
const BLOCKING_MOVE = Object.freeze({ from: 'f6', to: 'g8' });

/** The square of the king of black, in check from the new queen on h8. */
const CHECKED_KING_SQUARE = 'e8';

/** The first move of white. */
const FIRST_MOVE = Object.freeze({ from: 'e2', to: 'e4' });

/** The side whose panel is marked as the current player. */
const CURRENT_PLAYER_SELECTOR = `${CONTROL_SELECTOR}.${CURRENT_PLAYER_CLASS}`;

/**
 * Saved games that the page cannot replay, each with what makes it so: it must drop them and show
 * the starting position, without a console error.
 */
const UNPLAYABLE_SAVED_GAMES = Object.freeze([
  { name: 'text that is not JSON', text: '{"version":1,"moves":["e2e4"' },
  { name: 'a format of another version', text: '{"version":2,"moves":["e2e4"]}' },
  { name: 'an illegal move', text: '{"version":1,"moves":["e2e5"]}' },
  { name: 'a legal move, then an illegal one', text: '{"version":1,"moves":["e2e4","e2e4"]}' },
]);

/**
 * Reads what the page shows of the game: the piece on each square, the turns of the move list,
 * the captured pieces of each side and the side to move.
 *
 * @param {import('@playwright/test').Page} page The page of the game.
 * @returns {Promise<{
 *   squares: [string, string | null][],
 *   turns: string[],
 *   captures: string[],
 *   currentPlayer: string | null,
 * }>} The game as shown.
 */
function readShownGame(page) {
  return page.evaluate(
    ({ squareSelector, pieceSelector, turnSelector, captureIds, currentPlayerSelector }) => ({
      squares: [...document.querySelectorAll(squareSelector)].map((node) => [
        node.dataset.position,
        node.querySelector(pieceSelector)?.textContent ?? null,
      ]),
      turns: [...document.querySelectorAll(turnSelector)].map((item) => item.textContent.trim()),
      captures: captureIds.map((id) => document.getElementById(id).textContent),
      currentPlayer: document.querySelector(currentPlayerSelector)?.dataset.color ?? null,
    }),
    {
      squareSelector: BOARD_SQUARE_SELECTOR,
      pieceSelector: PIECE_SELECTOR,
      turnSelector: `${MOVE_LIST_SELECTOR} li`,
      captureIds: COLORS.map((color) => `${color}${CAPTURES_ID_SUFFIX}`),
      currentPlayerSelector: CURRENT_PLAYER_SELECTOR,
    }
  );
}

/**
 * Reads the saved game that `localStorage` keeps.
 *
 * @param {import('@playwright/test').Page} page The page of the game.
 * @returns {Promise<string | null>} Its text, or `null` when none is kept.
 */
function readSavedGame(page) {
  return page.evaluate((key) => localStorage.getItem(key), SAVED_GAME_KEY);
}

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('finds the position, the move list, the captures and the side to move after a reload', async ({
  page,
}) => {
  await playMoves({ page, moves: PROMOTION_GAME_MOVES });
  const shownGame = await readShownGame(page);
  expect(shownGame.turns).toHaveLength(5);
  expect(shownGame.currentPlayer).toBe('black');

  await page.reload();

  expect(await readShownGame(page)).toEqual(shownGame);
  await expect(getSquare({ page, square: PROMOTION_SQUARE }).locator(PIECE_SELECTOR)).toHaveText(
    queen.piece.white
  );
  await expect(getSquare({ page, square: CHECKED_KING_SQUARE })).toHaveClass(
    new RegExp(`\\b${CHECK_CLASS}\\b`)
  );

  await playMoves({ page, moves: [BLOCKING_MOVE] });
  await expect(page.locator(CURRENT_PLAYER_SELECTOR)).toHaveAttribute('data-color', 'white');
});

test('shows the starting position after "Nouvelle partie" and a reload', async ({ page }) => {
  const startingGame = await readShownGame(page);
  await playMoves({ page, moves: [FIRST_MOVE] });

  await press(page.getByRole('button', { name: NEW_GAME_BUTTON_NAME }));
  await page.reload();

  expect(await readShownGame(page)).toEqual(startingGame);
  expect(await readSavedGame(page)).toBeNull();
});

for (const { name, text } of UNPLAYABLE_SAVED_GAMES) {
  test(`shows the starting position from ${name}, and forgets it`, async ({ page }) => {
    const startingGame = await readShownGame(page);
    await page.evaluate(([key, value]) => localStorage.setItem(key, value), [SAVED_GAME_KEY, text]);

    await page.reload();

    expect(await readShownGame(page)).toEqual(startingGame);
    expect(await readSavedGame(page)).toBeNull();
  });
}
