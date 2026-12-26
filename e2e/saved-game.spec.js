import { NBSP } from '../apps/web/src/game/labels/constants.js';
import { SAVED_GAME_KEY } from '../apps/web/src/game/saved-game/constants.js';
import { serializeSavedGame } from '../apps/web/src/game/saved-game/utils.js';
import { BEFORE_PROMOTION } from '../apps/web/src/game/test-utils.js';
import { ROUTE_PATHS } from '../apps/web/src/routes/constants.js';
import { SQUARE_COUNT } from './helpers/board/constants.js';
import { press } from './helpers/board/utils.js';
import { expect, test } from './helpers/fixtures.js';
import {
  expectMoveList,
  getBoardSquare,
  getGameAction,
  playBoardMoves,
} from './helpers/game-screen/utils.js';

/**
 * A game as the former page kept it in `localStorage` before the app replaced it, written by hand
 * rather than by the serializer of the app: 1. e4 e5 2. Nf3, black to move.
 */
const FORMER_PAGE_SAVED_GAME = '{"version":1,"moves":["e2e4","e7e5","g1f3"]}';

/** The move list of `FORMER_PAGE_SAVED_GAME`, in French notation, as the list reads its text. */
const FORMER_PAGE_MOVE_LIST = '1.e4e52.Cf3';

/** The move of the pawn of b7, which takes the rook of a8 and promotes after `BEFORE_PROMOTION`. */
const PROMOTING_CAPTURE = Object.freeze({ from: 'b7', to: 'a8' });

/** The title of the modal that confirms a resignation, which names its dialog. */
const RESIGNATION_TITLE = `Abandonner la partie${NBSP}?`;

/** The first move of white. */
const FIRST_MOVE = Object.freeze({ from: 'e2', to: 'e4' });

/**
 * Saved games that the app cannot replay, each with what makes it so: it shows the starting
 * position, without a console error, and keeps the next game in place of it.
 */
const UNPLAYABLE_SAVED_GAMES = Object.freeze([
  { name: 'text that is not JSON', text: '{"version":1,"moves":["e2e4"' },
  { name: 'a format of another version', text: '{"version":2,"moves":["e2e4"]}' },
  { name: 'an illegal move', text: '{"version":1,"moves":["e2e5"]}' },
  { name: 'a legal move, then an illegal one', text: '{"version":1,"moves":["e2e4","e2e4"]}' },
]);

/**
 * Reads what the screen shows of the game: the name of each square, which says its piece, and the
 * text of each player strip, which says its captured pieces and whether it is its turn. It waits
 * for the whole board first: React renders the screen after the `load` event that `page.goto`
 * waits for, and the board would read empty before (#436).
 *
 * @param {import('@playwright/test').Page} page The page of the game.
 * @returns {Promise<{ squares: string[], players: string[] }>} The game as shown.
 */
async function readShownGame(page) {
  const squareCells = page.locator('[data-square]');
  await expect(squareCells).toHaveCount(SQUARE_COUNT);
  const squares = await squareCells.evaluateAll((nodes) =>
    nodes.map((node) => node.getAttribute('aria-label'))
  );
  const players = await page.locator('.player-strip').allTextContents();
  return { squares, players };
}

/**
 * Keeps a saved game in `localStorage`, as an earlier visit left it.
 *
 * @param {object} params
 * @param {import('@playwright/test').Page} params.page A page of the site.
 * @param {string} params.text The text of the saved game.
 */
function keepSavedGame({ page, text }) {
  return page.evaluate(([key, value]) => localStorage.setItem(key, value), [SAVED_GAME_KEY, text]);
}

/**
 * Reads the saved game that `localStorage` keeps.
 *
 * @param {import('@playwright/test').Page} page A page of the site.
 * @returns {Promise<string | null>} Its text, or `null` when none is kept.
 */
function readSavedGame(page) {
  return page.evaluate((key) => localStorage.getItem(key), SAVED_GAME_KEY);
}

test('goes on with the game that the former page kept, from the home', async ({ page }) => {
  await page.goto(ROUTE_PATHS.home);
  await keepSavedGame({ page, text: FORMER_PAGE_SAVED_GAME });
  await page.reload();

  await press(page.getByRole('link', { name: 'Jouer maintenant' }));

  await expect(page).toHaveURL(new RegExp(`${ROUTE_PATHS.localGame}$`));
  await expect(getBoardSquare({ page, square: 'f3' })).toHaveAccessibleName('f3, cavalier blanc');
  await expect(page.getByText('Aux noirs de jouer', { exact: true })).toBeVisible();
  await expectMoveList({ page, text: FORMER_PAGE_MOVE_LIST });
});

test('finds the position, the captures and the side to move after a reload', async ({ page }) => {
  await page.goto(ROUTE_PATHS.localGame);
  await keepSavedGame({ page, text: serializeSavedGame({ moves: [...BEFORE_PROMOTION] }) });
  await page.reload();
  await playBoardMoves({ page, moves: [PROMOTING_CAPTURE] });
  const promotionChoice = page.getByRole('dialog', { name: 'Promouvoir le pion en' });
  await press(promotionChoice.getByRole('button', { name: 'Dame' }));
  await expect(getBoardSquare({ page, square: 'a8' })).toHaveAccessibleName('a8, dame blanche');
  const shownGame = await readShownGame(page);

  await page.reload();

  await expect(getBoardSquare({ page, square: 'a8' })).toHaveAccessibleName('a8, dame blanche');
  expect(await readShownGame(page)).toEqual(shownGame);
  await expectMoveList({ page, text: '5.bxa8=D', isPart: true });
  await expect(page.getByText('Aux noirs de jouer', { exact: true })).toBeVisible();
});

test('shows the starting position after « Rejouer » and a reload', async ({ page }) => {
  await page.goto(ROUTE_PATHS.localGame);
  const startingGame = await readShownGame(page);
  await playBoardMoves({ page, moves: [FIRST_MOVE] });
  await expect(getBoardSquare({ page, square: 'e4' })).toHaveAccessibleName('e4, pion blanc');
  await press(await getGameAction({ page, name: 'Abandonner' }));
  await press(
    page
      .getByRole('dialog', { name: RESIGNATION_TITLE })
      .getByRole('button', { name: 'Abandonner' })
  );

  await press(page.getByRole('button', { name: 'Rejouer' }));
  await page.reload();

  await expect(page.getByText('Aucun coup joué')).toBeVisible();
  expect(await readShownGame(page)).toEqual(startingGame);
  expect(await readSavedGame(page)).toBeNull();
});

for (const { name, text } of UNPLAYABLE_SAVED_GAMES) {
  test(`shows the starting position from ${name}, then keeps the next game`, async ({ page }) => {
    await page.goto(ROUTE_PATHS.localGame);
    const startingGame = await readShownGame(page);
    await keepSavedGame({ page, text });

    await page.reload();

    await expect(page.getByText('Aux blancs de jouer', { exact: true })).toBeVisible();
    expect(await readShownGame(page)).toEqual(startingGame);

    await playBoardMoves({ page, moves: [FIRST_MOVE] });
    expect(JSON.parse(await readSavedGame(page))).toMatchObject(
      JSON.parse(serializeSavedGame({ moves: ['e2e4'] }))
    );
  });
}
