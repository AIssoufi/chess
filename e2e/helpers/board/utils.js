import { expect, test } from '@playwright/test';
import { BOARD_FILES, BOARD_SIZE, SQUARE_PATTERN } from '@chess/rules';
import { GRID_TOLERANCE_PX, OUTLINE_PAINT_ORDERS, SMALL_PIECE_MAX_SIZE_PX } from './constants.js';

/**
 * Presses an element as a player of the running project would: a tap on a touch screen project,
 * a click elsewhere. It reads the `hasTouch` of the project, not a `test.use` override.
 *
 * @param {import('@playwright/test').Locator} locator The element to press.
 * @returns {Promise<void>} Resolves once the element is pressed.
 */
export function press(locator) {
  const isTouchProject = Boolean(test.info().project.use.hasTouch);
  return isTouchProject ? locator.tap() : locator.click();
}

/**
 * Gives the place a square must take on the board, white at the bottom: its column, from the left,
 * and its row, from the top.
 *
 * @param {string} square The square, from `a1` to `h8`.
 * @returns {{ column: number, row: number } | null} The column and the row, both from 0 to 7, or
 *   `null` for a value that is not a square.
 */
export function getGridPlace(square) {
  const isSquare = typeof square === 'string' && SQUARE_PATTERN.test(square);
  if (!isSquare) return null;

  return {
    column: BOARD_FILES.indexOf(square[0]),
    row: BOARD_SIZE - Number(square[1]),
  };
}

/**
 * Tells whether two boxes share more than the subpixel rounding of their edges.
 *
 * @param {object} params
 * @param {{ left: number, top: number, right: number, bottom: number }} params.first A box.
 * @param {{ left: number, top: number, right: number, bottom: number }} params.second Another box.
 * @returns {boolean} `true` when the boxes overlap, `false` when one of them is missing.
 */
export function areOverlapping({ first, second } = {}) {
  const isEitherMissing = !first || !second;
  if (isEitherMissing) return false;

  const sharedWidth = Math.min(first.right, second.right) - Math.max(first.left, second.left);
  const sharedHeight = Math.min(first.bottom, second.bottom) - Math.max(first.top, second.top);
  return sharedWidth > GRID_TOLERANCE_PX && sharedHeight > GRID_TOLERANCE_PX;
}

/**
 * Turns a Playwright bounding box into the sides that `areOverlapping` compares.
 *
 * @param {{ x: number, y: number, width: number, height: number } | null} [box] The box of a node,
 * `null` for a hidden one.
 * @returns {{ left: number, top: number, right: number, bottom: number } | null} Its four sides,
 * `null` when it has no box.
 */
export function toSides(box) {
  if (!box) return null;

  const { x, y, width, height } = box;
  return { left: x, top: y, right: x + width, bottom: y + height };
}

/**
 * Checks that the outline of a white piece goes under its fill at 40 px or less, so that it keeps
 * its full shape, and stays over it above.
 *
 * @param {import('@playwright/test').Locator} piece The glyph of the piece.
 * @returns {Promise<number>} The size of the piece, in CSS pixels, for a test that expects a small
 *   one or a large one.
 */
export async function expectOutlineOfWhitePiece(piece) {
  const size = await piece.evaluate((element) =>
    Number.parseFloat(getComputedStyle(element).fontSize)
  );
  const { underFill, overFill } = OUTLINE_PAINT_ORDERS;
  await expect(piece).toHaveCSS(
    'paint-order',
    size <= SMALL_PIECE_MAX_SIZE_PX ? underFill : overFill
  );
  return size;
}
