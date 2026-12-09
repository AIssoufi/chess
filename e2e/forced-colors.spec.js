import { ROUTE_PATHS } from '../apps/web/src/routes/constants.js';
import { press } from './helpers/board/utils.js';
import { NO_SHADOW } from './helpers/contrast/constants.js';
import { expect, test } from './helpers/fixtures.js';
import { getBoardSquare, playBoardMoves } from './helpers/game-screen/utils.js';

/** The color schemes of a system in forced colors mode, each with its own palette. */
const COLOR_SCHEMES = Object.freeze(['light', 'dark']);

/** 1. e4 d5: the pawn of white on e4 may then move to the empty e5 or take the pawn on d5. */
const CAPTURE_OPENING_MOVES = Object.freeze([
  { from: 'e2', to: 'e4' },
  { from: 'd7', to: 'd5' },
]);

/** 1. e4 f5 2. Qh5+: the queen of white checks the king of black on e8. */
const CHECK_MOVES = Object.freeze([
  { from: 'e2', to: 'e4' },
  { from: 'f7', to: 'f5' },
  { from: 'd1', to: 'h5' },
]);

/** The king in check after `CHECK_MOVES`. */
const CHECKED_SQUARE = 'e8';

/** The pawn selected after `CAPTURE_OPENING_MOVES`, on a light square. */
const SELECTED_SQUARE = 'e4';

/** The empty square that the selected pawn can reach, marked with a dot. */
const EMPTY_TARGET = 'e5';

/** The square of the pawn that the selected pawn can take, marked with a ring. */
const CAPTURE_TARGET = 'd5';

/** The target square of the last move of `CAPTURE_OPENING_MOVES`, a light square. */
const LAST_MOVE_SQUARE = 'd5';

/** A light square that no move nor mark reaches, holding a white piece. */
const PLAIN_LIGHT_SQUARE = 'b1';

/** A square that holds a black piece and that no move reaches. */
const BLACK_PIECE_SQUARE = 'a8';

/** The elements whose paint the forced colors mode must leave as it is, from the board inward. */
const PAINTED_SELECTOR = '.board, .board *, .board-picture, .board-picture *, .ec-piece';

/** The computed `content` of a pseudo-element that draws no text: none, or an empty string. */
const TEXTLESS_CONTENTS = Object.freeze(['none', 'normal', '""']);

/** The computed background of a box that paints none. */
const NO_BACKGROUND = 'rgba(0, 0, 0, 0)';

/**
 * Reads what each element of the boards and each chess piece of the page paints: its background
 * and its shadows, the colors of its text when it draws one, such as a piece or a coordinate, the
 * color of its border when it has one, such as the ring of a capture, and the same of its
 * `::before`, such as the glow of a king in check. A color that an element only inherits and does
 * not paint is left out: Firefox forces the one that the board inherits from the page.
 *
 * @param {import('@playwright/test').Page} page The page.
 * @returns {Promise<Record<string, unknown>[]>} The paint of each element, in document order, with
 *   its classes and the square it sits on.
 */
function readPaint(page) {
  return page.evaluate(
    ({ selector, textlessContents }) => {
      const readStyle = ({ style, drawsText }) => ({
        background: style.backgroundColor,
        backgroundImage: style.backgroundImage,
        boxShadow: style.boxShadow,
        text: drawsText
          ? { color: style.color, shadow: style.textShadow, stroke: style.webkitTextStrokeColor }
          : null,
        border: style.borderTopStyle === 'none' ? null : style.borderTopColor,
      });
      return [...document.querySelectorAll(selector)].map((node) => {
        const drawsText = [...node.childNodes].some(
          (child) => child.nodeType === Node.TEXT_NODE && child.textContent.trim() !== ''
        );
        const before = getComputedStyle(node, '::before');
        return {
          element: `${node.className} ${node.closest('[data-square]')?.dataset.square ?? ''}`,
          ...readStyle({ style: getComputedStyle(node), drawsText }),
          before: readStyle({
            style: before,
            drawsText: !textlessContents.includes(before.content),
          }),
        };
      });
    },
    { selector: PAINTED_SELECTOR, textlessContents: TEXTLESS_CONTENTS }
  );
}

/**
 * Reads what one square of the board and its marks paint.
 *
 * @param {object} params
 * @param {import('@playwright/test').Page} params.page The page of the game.
 * @param {string} params.square The square, from `a1` to `h8`.
 * @returns {Promise<{ background: string, boxShadow: string, pieceColor: string | null,
 *   hint: { background: string, boxShadow: string, border: string } | null }>} Its paint.
 */
function readSquare({ page, square }) {
  return getBoardSquare({ page, square }).evaluate((node) => {
    const style = getComputedStyle(node);
    const piece = node.querySelector('.board__piece');
    const hint = node.querySelector('.board__hint');
    const hintStyle = hint && getComputedStyle(hint);
    return {
      background: style.backgroundColor,
      boxShadow: style.boxShadow,
      pieceColor: piece && getComputedStyle(piece).color,
      hint: hintStyle && {
        background: hintStyle.backgroundColor,
        boxShadow: hintStyle.boxShadow,
        border: hintStyle.borderTopColor,
      },
    };
  });
}

/**
 * Checks that the page paints its boards and its pieces in forced colors mode exactly as it does
 * without it, then leaves the page in forced colors mode.
 *
 * @param {import('@playwright/test').Page} page The page, outside forced colors mode.
 */
async function expectSamePaintInForcedColors(page) {
  const paint = await readPaint(page);
  expect(paint.length).toBeGreaterThan(0);

  await page.emulateMedia({ forcedColors: 'active' });

  expect(await page.evaluate(() => matchMedia('(forced-colors: active)').matches)).toBe(true);
  expect(await readPaint(page)).toEqual(paint);
}

test.skip(
  ({ browserName }) => browserName === 'webkit',
  'WebKit matches the media query under emulation, but paints the normal colors of the page'
);

for (const colorScheme of COLOR_SCHEMES) {
  test.describe(`forced colors, ${colorScheme} scheme`, () => {
    test.use({ colorScheme });

    test('keeps the squares, the marks, the focus and the pieces of the board', async ({
      page,
    }) => {
      await page.goto(ROUTE_PATHS.localGame);
      await playBoardMoves({ page, moves: CAPTURE_OPENING_MOVES });
      await press(getBoardSquare({ page, square: SELECTED_SQUARE }));
      // Back and forth with the arrows, so that the selected square shows the focus of a keyboard.
      await page.keyboard.press('ArrowRight');
      await page.keyboard.press('ArrowLeft');
      await expect(getBoardSquare({ page, square: SELECTED_SQUARE })).toBeFocused();

      await expectSamePaintInForcedColors(page);

      const plain = await readSquare({ page, square: PLAIN_LIGHT_SQUARE });
      const selected = await readSquare({ page, square: SELECTED_SQUARE });
      const lastMove = await readSquare({ page, square: LAST_MOVE_SQUARE });
      const blackPiece = await readSquare({ page, square: BLACK_PIECE_SQUARE });
      const dot = await readSquare({ page, square: EMPTY_TARGET });
      const ring = await readSquare({ page, square: CAPTURE_TARGET });
      expect(selected.background).not.toBe(plain.background);
      expect(lastMove.background).not.toBe(plain.background);
      expect(selected.boxShadow).not.toBe(NO_SHADOW);
      expect(plain.pieceColor).not.toBe(blackPiece.pieceColor);
      expect(dot.hint.background).not.toBe(NO_BACKGROUND);
      expect([ring.hint.boxShadow, ring.hint.border]).not.toEqual([NO_SHADOW, NO_BACKGROUND]);
    });

    test('keeps the glow of a king in check', async ({ page }) => {
      await page.goto(ROUTE_PATHS.localGame);
      await playBoardMoves({ page, moves: CHECK_MOVES });
      await expect(getBoardSquare({ page, square: CHECKED_SQUARE })).toHaveClass(
        /\bboard__square--check\b/
      );

      await expectSamePaintInForcedColors(page);
    });

    test('keeps the squares and the pieces of the board of the home', async ({ page }) => {
      await page.goto(ROUTE_PATHS.home);
      await expect(page.locator('.board-picture')).toBeVisible();

      await expectSamePaintInForcedColors(page);
    });
  });
}
