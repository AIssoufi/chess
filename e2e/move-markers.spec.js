import { ROUTE_PATHS } from '../apps/web/src/routes/constants.js';
import { press } from './helpers/board/utils.js';
import { expect, test } from './helpers/fixtures.js';
import { getBoardSquare, playBoardMoves } from './helpers/game-screen/utils.js';
import { waitForEndOfAnimations } from './helpers/web/utils.js';

/** 1. e4 d5: the pawn of white on e4 may then move to the empty e5 or take the pawn on d5. */
const CAPTURE_OPENING_MOVES = Object.freeze([
  { from: 'e2', to: 'e4' },
  { from: 'd7', to: 'd5' },
]);

/** The pawn selected after `CAPTURE_OPENING_MOVES`. */
const SELECTED_SQUARE = 'e4';

/** The empty square that the selected pawn can reach, marked with a dot. */
const EMPTY_TARGET = 'e5';

/** The square of the pawn that the selected pawn can take, marked with a ring. */
const CAPTURE_TARGET = 'd5';

/** The start and target squares of the last move of `CAPTURE_OPENING_MOVES`. */
const LAST_MOVE_SQUARES = Object.freeze(['d5', 'd7']);

/** The computed color of a transparent background. */
const TRANSPARENT = 'rgba(0, 0, 0, 0)';

/**
 * Reads the hint of a square, the dot or the ring of a possible move, with the side of the square.
 *
 * @param {import('@playwright/test').Locator} square The square.
 * @returns {Promise<{ width: number, borderWidth: number, background: string,
 *   squareWidth: number }>} The width, the border width and the background of the hint, in CSS
 *   pixels, with the width of the square.
 */
function readHint(square) {
  return square.evaluate((node) => {
    const hint = node.querySelector('.board__hint');
    const style = getComputedStyle(hint);
    return {
      width: hint.getBoundingClientRect().width,
      borderWidth: parseFloat(style.borderTopWidth),
      background: style.backgroundColor,
      squareWidth: node.getBoundingClientRect().width,
    };
  });
}

/**
 * Reads the layout of the page: the size of its scrolling area and the box of each square, in CSS
 * pixels from the top left corner of the viewport.
 *
 * @param {import('@playwright/test').Page} page The page of the game.
 * @returns {Promise<{ scrollWidth: number, scrollHeight: number,
 *   squares: { square: string, left: number, top: number, width: number, height: number }[] }>}
 *   The layout.
 */
function readLayout(page) {
  return page.evaluate(() => {
    const root = document.documentElement;
    const squares = [...document.querySelectorAll('[data-square]')].map((node) => {
      const { left, top, width, height } = node.getBoundingClientRect();
      return { square: node.dataset.square, left, top, width, height };
    });
    return { scrollWidth: root.scrollWidth, scrollHeight: root.scrollHeight, squares };
  });
}

/**
 * Lists the squares that the board paints in another color than the plain light or dark of their
 * shade, as the selection and the last move tint them.
 *
 * @param {import('@playwright/test').Page} page The page of the game.
 * @returns {Promise<{ square: string, background: string }[]>} The tinted squares, sorted by name.
 */
function readTintedSquares(page) {
  return page.evaluate(() => {
    const probe = document.createElement('span');
    document.body.append(probe);
    const readToken = (token) => {
      probe.style.backgroundColor = `var(${token})`;
      return getComputedStyle(probe).backgroundColor;
    };
    const plain = { light: readToken('--board-light'), dark: readToken('--board-dark') };
    probe.remove();
    return [...document.querySelectorAll('[data-square]')]
      .map((node) => {
        const shade = node.classList.contains('board__square--light') ? 'light' : 'dark';
        const { backgroundColor } = getComputedStyle(node);
        return { square: node.dataset.square, background: backgroundColor, plain: plain[shade] };
      })
      .filter(({ background, plain: plainBackground }) => background !== plainBackground)
      .map(({ square, background }) => ({ square, background }))
      .sort((first, second) => first.square.localeCompare(second.square));
  });
}

test.beforeEach(async ({ page }) => {
  await page.goto(ROUTE_PATHS.localGame);
  await playBoardMoves({ page, moves: CAPTURE_OPENING_MOVES });
});

test('marks an empty target with a dot and a capture with a ring', async ({ page }) => {
  await press(getBoardSquare({ page, square: SELECTED_SQUARE }));

  const dot = await readHint(getBoardSquare({ page, square: EMPTY_TARGET }));
  expect(dot.borderWidth).toBe(0);
  expect(dot.background).not.toBe(TRANSPARENT);
  expect(dot.width).toBeLessThan(dot.squareWidth / 2);

  const ring = await readHint(getBoardSquare({ page, square: CAPTURE_TARGET }));
  expect(ring.borderWidth).toBeGreaterThan(0);
  expect(ring.background).toBe(TRANSPARENT);
  expect(ring.width).toBeGreaterThan(ring.squareWidth / 2);
  await expect(page.locator('.board__hint')).toHaveCount(2);
});

test('paints the piece to capture over its ring', async ({ page }) => {
  await press(getBoardSquare({ page, square: SELECTED_SQUARE }));
  const target = getBoardSquare({ page, square: CAPTURE_TARGET });
  await expect(target.locator('.board__hint--ring')).toHaveCount(1);
  // The pawn of d5 may still slide from d7, away from the middle of its square.
  await waitForEndOfAnimations(page);

  // The piece and the hint let the presses through to their square: let the probe find them.
  const topClassName = await target.evaluate((node) => {
    for (const layer of node.querySelectorAll('.board__hint, .board__piece')) {
      layer.style.pointerEvents = 'auto';
    }
    const { left, top, width, height } = node.getBoundingClientRect();
    return document.elementFromPoint(left + width / 2, top + height / 2)?.className ?? '';
  });
  expect(topClassName).toContain('board__piece');
});

test('moves no square when the markers show', async ({ page }) => {
  const before = await readLayout(page);

  await press(getBoardSquare({ page, square: SELECTED_SQUARE }));

  await expect(page.locator('.board__hint')).toHaveCount(2);
  expect(await readLayout(page)).toEqual(before);
});

test('tints the squares of the last move, then the selected one in its own color', async ({
  page,
}) => {
  const lastMove = await readTintedSquares(page);
  expect(lastMove.map(({ square }) => square)).toEqual(LAST_MOVE_SQUARES);

  await press(getBoardSquare({ page, square: SELECTED_SQUARE }));
  await expect(getBoardSquare({ page, square: SELECTED_SQUARE })).toHaveAccessibleName(
    /sélectionnée?$/
  );

  const tinted = await readTintedSquares(page);
  expect(tinted.map(({ square }) => square)).toEqual([...LAST_MOVE_SQUARES, SELECTED_SQUARE]);
  const selected = tinted.find(({ square }) => square === SELECTED_SQUARE);
  // e4 and d5 are both light squares: the selection takes a color of its own.
  const lastMoveOfSameShade = tinted.find(({ square }) => square === 'd5');
  expect(selected.background).not.toBe(lastMoveOfSameShade.background);
});
