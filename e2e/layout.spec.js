import { ROUTE_PATHS } from '../apps/web/src/routes/constants.js';
import { GRID_TOLERANCE_PX } from './helpers/board/constants.js';
import { areOverlapping, getGridPlace, toSides } from './helpers/board/utils.js';
import { expect, test } from './helpers/fixtures.js';

/**
 * The windows of the layout checks, held upright: the smallest phone, a phone, a tablet and a
 * laptop. A phone held sideways waits for a layout of its own (deviation #391).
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
      const { board, squares, scrollWidth, clientWidth } = await readLayout(page);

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
        expect(Math.abs(top - (board.top + row * size)), square).toBeLessThanOrEqual(
          GRID_TOLERANCE_PX
        );
      }
      expect(board.left).toBeGreaterThanOrEqual(0);
      expect(board.right).toBeLessThanOrEqual(clientWidth);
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
