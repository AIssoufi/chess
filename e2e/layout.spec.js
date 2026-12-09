import { BEFORE_PROMOTION } from '../apps/web/src/game/test-utils.js';
import { ROUTE_PATHS } from '../apps/web/src/routes/constants.js';
import { GRID_TOLERANCE_PX } from './helpers/board/constants.js';
import { areOverlapping, getGridPlace, press, toSides } from './helpers/board/utils.js';
import { expect, test } from './helpers/fixtures.js';
import { openKeptGame, playBoardMoves } from './helpers/game-screen/utils.js';

/**
 * The windows of the layout checks, held upright: the smallest phone, a phone, a tablet and a
 * laptop.
 */
const LAYOUT_VIEWPORTS = Object.freeze([
  { width: 320, height: 568 },
  { width: 390, height: 800 },
  { width: 768, height: 1024 },
  { width: 1280, height: 800 },
]);

/** The squares of a board. */
const SQUARE_COUNT = 64;

/**
 * The bounds of the side of a square, in CSS pixels: 36 px on the smallest phone, 75 px for the
 * board of 600 px of a laptop.
 */
const MIN_SQUARE_SIZE_PX = 36;
const MAX_SQUARE_SIZE_PX = 75;

/**
 * Reads the layout of the game: the size of the page and of its scrolling area, the box of the
 * board, of each of its squares, of the strips of the players and of the side panel, in CSS pixels
 * from the top left corner of the viewport.
 *
 * @param {import('@playwright/test').Page} page The page of the game.
 * @returns {Promise<{ scrollWidth: number, clientWidth: number, clientHeight: number,
 *   board: { left: number, top: number, right: number, bottom: number },
 *   squares: { square: string, left: number, top: number, width: number, height: number }[],
 *   strips: { left: number, top: number, right: number, bottom: number }[] }>} The layout.
 */
function readLayout(page) {
  return page.evaluate(() => {
    const root = document.documentElement;
    const toBox = (node) => {
      const { left, top, right, bottom, width, height } = node.getBoundingClientRect();
      return { left, top, right, bottom, width, height };
    };
    return {
      scrollWidth: root.scrollWidth,
      clientWidth: root.clientWidth,
      clientHeight: root.clientHeight,
      board: toBox(document.querySelector('.board')),
      squares: [...document.querySelectorAll('[data-square]')].map((node) => ({
        square: node.dataset.square,
        ...toBox(node),
      })),
      strips: [...document.querySelectorAll('.player-strip')].map(toBox),
    };
  });
}

/**
 * Checks that the 64 squares of the board lie in a grid of squares of the same size, white at the
 * bottom, and that the board and the page stay inside the width of the window.
 *
 * @param {Awaited<ReturnType<typeof readLayout>>} layout The layout of the game.
 */
function expectSquareGrid({ board, squares, scrollWidth, clientWidth }) {
  expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
  expect(squares).toHaveLength(SQUARE_COUNT);
  const size = squares[0].width;
  expect(size).toBeGreaterThanOrEqual(MIN_SQUARE_SIZE_PX);
  expect(size).toBeLessThanOrEqual(MAX_SQUARE_SIZE_PX);
  for (const { square, left, top, width: squareWidth, height: squareHeight } of squares) {
    const { column, row } = getGridPlace(square);
    expect(Math.abs(squareWidth - size), square).toBeLessThanOrEqual(GRID_TOLERANCE_PX);
    expect(Math.abs(squareHeight - size), square).toBeLessThanOrEqual(GRID_TOLERANCE_PX);
    expect(Math.abs(left - (board.left + column * size)), square).toBeLessThanOrEqual(
      GRID_TOLERANCE_PX
    );
    expect(Math.abs(top - (board.top + row * size)), square).toBeLessThanOrEqual(GRID_TOLERANCE_PX);
  }
  expect(board.left).toBeGreaterThanOrEqual(0);
  expect(board.right).toBeLessThanOrEqual(clientWidth);
}

for (const viewport of LAYOUT_VIEWPORTS) {
  const { width, height } = viewport;

  test.describe(`at ${width}x${height}`, () => {
    test.use({ viewport });

    test.beforeEach(async ({ page }) => {
      await page.goto(ROUTE_PATHS.localGame);
      await expect(page.locator('[data-square="e2"]')).toBeVisible();
    });

    test('lays out the 64 squares in a grid, white at the bottom, inside the width', async ({
      page,
    }) => {
      expectSquareGrid(await readLayout(page));
    });

    test('shows the whole board without scrolling, clear of the strips of the players', async ({
      page,
    }) => {
      const { board, strips, clientHeight } = await readLayout(page);

      expect(board.top).toBeGreaterThanOrEqual(0);
      expect(board.bottom).toBeLessThanOrEqual(clientHeight);
      expect(strips).toHaveLength(2);
      for (const strip of strips) {
        expect(areOverlapping({ first: board, second: strip })).toBe(false);
      }
      const panel = toSides(await page.getByRole('complementary').boundingBox());
      expect(areOverlapping({ first: board, second: panel })).toBe(false);
    });
  });
}

/**
 * The windows of a phone held sideways, 500 px high at most, where the game screens take a layout
 * of their own (deviation #391): the smallest phone and a phone of today.
 */
const SIDEWAYS_VIEWPORTS = Object.freeze([
  { width: 568, height: 320 },
  { width: 844, height: 390 },
]);

/**
 * The game screens, and how a player opens each of them: the game against the computer with
 * white, so that white stays at the bottom of the board.
 */
const GAME_SCREENS = Object.freeze([
  {
    name: 'the local game',
    open: (page) => page.goto(ROUTE_PATHS.localGame),
  },
  {
    name: 'the game against the computer',
    open: async (page) => {
      await page.goto(ROUTE_PATHS.computerSettings);
      await press(page.getByRole('radio', { name: 'Blancs' }));
      await press(page.getByRole('button', { name: /^Commencer/ }));
      await expect(page).toHaveURL(new RegExp(`${ROUTE_PATHS.computerGame}$`));
    },
  },
]);

/** The move of the pawn of b7 to its last rank, after `BEFORE_PROMOTION`: it takes on a8. */
const PROMOTING_MOVE = Object.freeze({ from: 'b7', to: 'a8' });

/**
 * Reads the box of an element and the size of the window, in CSS pixels from the top left corner
 * of the viewport.
 *
 * @param {import('@playwright/test').Locator} locator The element.
 * @returns {Promise<{ box: { left: number, top: number, right: number, bottom: number },
 *   clientWidth: number, clientHeight: number }>} Its box and the size of the window.
 */
function readBoxInWindow(locator) {
  return locator.evaluate((node) => {
    const { left, top, right, bottom } = node.getBoundingClientRect();
    const root = document.documentElement;
    return {
      box: { left, top, right, bottom },
      clientWidth: root.clientWidth,
      clientHeight: root.clientHeight,
    };
  });
}

for (const viewport of SIDEWAYS_VIEWPORTS) {
  const { width, height } = viewport;

  test.describe(`on a phone held sideways at ${width}x${height} (#391)`, () => {
    test.use({ viewport });

    for (const { name, open } of GAME_SCREENS) {
      test(`shows the whole board of ${name} without scrolling, beside its column`, async ({
        page,
      }) => {
        await open(page);
        await expect(page.locator('[data-square="e2"]')).toBeVisible();

        await expect(page.getByRole('banner')).toHaveCount(0);
        const layout = await readLayout(page);
        expectSquareGrid(layout);
        const { board, strips, clientHeight } = layout;
        expect(board.top).toBeGreaterThanOrEqual(0);
        expect(board.bottom).toBeLessThanOrEqual(clientHeight);
        expect(
          await page.evaluate(() => document.documentElement.scrollHeight)
        ).toBeLessThanOrEqual(clientHeight);
        expect(strips).toHaveLength(2);
        const bar = await readBoxInWindow(
          page.getByRole('navigation', { name: 'Actions de partie' })
        );
        for (const part of [...strips, bar.box]) {
          expect(areOverlapping({ first: board, second: part })).toBe(false);
          expect(part.left).toBeGreaterThanOrEqual(board.right);
          expect(part.bottom).toBeLessThanOrEqual(clientHeight);
        }
        await expect(page.getByRole('link', { name: 'Accueil', exact: true })).toBeVisible();
      });
    }

    test('fits the promotion choice inside the screen, without scrolling', async ({ page }) => {
      await openKeptGame({ page, moves: BEFORE_PROMOTION });

      await playBoardMoves({ page, moves: [PROMOTING_MOVE] });

      const chooser = page.getByRole('dialog', { name: 'Promouvoir le pion en' });
      await expect(chooser).toBeVisible();
      expect(await page.evaluate(() => window.scrollY)).toBe(0);
      const { box, clientWidth, clientHeight } = await readBoxInWindow(chooser);
      expect(box.left).toBeGreaterThanOrEqual(0);
      expect(box.top).toBeGreaterThanOrEqual(0);
      expect(box.right).toBeLessThanOrEqual(clientWidth);
      expect(box.bottom).toBeLessThanOrEqual(clientHeight);
      await press(chooser.getByRole('button', { name: 'Dame' }));
      await expect(page.locator('[data-square="a8"]')).toHaveAttribute(
        'aria-label',
        'a8, dame blanche'
      );
    });
  });
}
