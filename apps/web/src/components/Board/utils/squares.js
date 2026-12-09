import { BOARD_FILES, BOARD_SIZE, FIRST_RANK, isSquare } from '@chess/rules';
import { COORDINATE_CLASSES, NAVIGATION_STEPS, SHORTCUT_MODIFIERS } from '../constants.js';

/** The number of shades of the squares, light and dark, which alternate. */
const SQUARE_SHADE_COUNT = 2;

/** Where the center of a square sits, as a share of its side from its top left corner. */
const SQUARE_CENTER = 0.5;

/**
 * Returns the column and the row where a square is shown, from the top left corner.
 *
 * @param {object} params
 * @param {string} params.square The square, such as `'e4'`.
 * @param {'white' | 'black'} params.orientation The side shown at the bottom.
 * @returns {{ column: number, row: number }} The column and the row, from 0.
 * @example
 * getDisplayPosition({ square: 'a1', orientation: 'white' }); // { column: 0, row: 7 }
 * getDisplayPosition({ square: 'a1', orientation: 'black' }); // { column: 7, row: 0 }
 */
export function getDisplayPosition({ square, orientation }) {
  const fileIndex = BOARD_FILES.indexOf(square[0]);
  const rankIndex = Number(square[1]) - FIRST_RANK;
  const last = BOARD_SIZE - 1;
  if (orientation === 'black') return { column: last - fileIndex, row: rankIndex };
  return { column: fileIndex, row: last - rankIndex };
}

/**
 * Returns the square shown at a column and a row.
 *
 * @param {object} params
 * @param {number} params.column The column, from 0 on the left.
 * @param {number} params.row The row, from 0 at the top.
 * @param {'white' | 'black'} params.orientation The side shown at the bottom.
 * @returns {string} The square.
 */
function getSquareAt({ column, row, orientation }) {
  const last = BOARD_SIZE - 1;
  const isBlackBelow = orientation === 'black';
  const fileIndex = isBlackBelow ? last - column : column;
  const rankIndex = isBlackBelow ? row : last - row;
  return `${BOARD_FILES[fileIndex]}${rankIndex + FIRST_RANK}`;
}

/**
 * @typedef {object} BoardPointParams
 * @property {{ x: number, y: number }} point Where the pointer is, from the top left corner of
 *   the window, in pixels, as `clientX` and `clientY` give it.
 * @property {{ left: number, top: number, width: number, height: number }} rect The box of the
 *   board, as `getBoundingClientRect` measures it.
 * @property {'white' | 'black'} orientation The side shown at the bottom.
 */

/**
 * Tells whether a column or a row lies on the board.
 *
 * @param {number} index The column or the row, from 0.
 * @returns {boolean} `true` from 0 to 7.
 */
function isOnBoard(index) {
  return Number.isInteger(index) && index >= 0 && index < BOARD_SIZE;
}

/**
 * Returns the square under a point of the screen, such as where the player lets go of a piece.
 *
 * @param {BoardPointParams} params
 * @returns {string | null} The square, or `null` off the board or for a board with no size.
 * @example
 * const rect = { left: 0, top: 0, width: 600, height: 600 };
 * getSquareAtPoint({ point: { x: 10, y: 590 }, rect, orientation: 'white' }); // 'a1'
 * getSquareAtPoint({ point: { x: 10, y: 590 }, rect, orientation: 'black' }); // 'h8'
 * getSquareAtPoint({ point: { x: 610, y: 590 }, rect, orientation: 'white' }); // null
 */
export function getSquareAtPoint({ point, rect, orientation }) {
  const column = Math.floor(((point.x - rect.left) * BOARD_SIZE) / rect.width);
  const row = Math.floor(((point.y - rect.top) * BOARD_SIZE) / rect.height);
  const isInside = isOnBoard(column) && isOnBoard(row);
  return isInside ? getSquareAt({ column, row, orientation }) : null;
}

/**
 * Measures how far a point of the screen lies from the center of a square, such as how far the
 * player carried a piece from its square.
 *
 * @param {BoardPointParams & { square: string }} params The point, the board, and the square,
 *   such as `'e2'`.
 * @returns {{ x: number, y: number }} The distance, in pixels, right and down being positive;
 *   `{ x: 0, y: 0 }` for a value that is not a square or a point that is not a number.
 * @example
 * const rect = { left: 0, top: 0, width: 600, height: 600 };
 * getPointerOffset({ point: { x: 337.5, y: 300 }, square: 'e4', rect, orientation: 'white' });
 * // { x: 0, y: -37.5 }
 */
export function getPointerOffset({ point, square, rect, orientation }) {
  if (!isSquare(square)) return { x: 0, y: 0 };
  const { column, row } = getDisplayPosition({ square, orientation });
  const centerX = rect.left + ((column + SQUARE_CENTER) * rect.width) / BOARD_SIZE;
  const centerY = rect.top + ((row + SQUARE_CENTER) * rect.height) / BOARD_SIZE;
  const offset = { x: point.x - centerX, y: point.y - centerY };
  const isMeasured = Number.isFinite(offset.x) && Number.isFinite(offset.y);
  return isMeasured ? offset : { x: 0, y: 0 };
}

/**
 * Lists the 64 squares in the order the board shows them, row by row from the top.
 *
 * @param {'white' | 'black'} orientation The side shown at the bottom.
 * @returns {string[][]} The eight rows, each of eight squares from the left.
 * @example
 * getDisplayRows('white')[0][0]; // 'a8'
 * getDisplayRows('black')[0][0]; // 'h1'
 */
export function getDisplayRows(orientation) {
  return Array.from({ length: BOARD_SIZE }, (_, row) =>
    Array.from({ length: BOARD_SIZE }, (__, column) => getSquareAt({ column, row, orientation }))
  );
}

/**
 * Tells whether a square is light: seen from white, a1 is dark and h1 is light.
 *
 * @param {string} square The square.
 * @returns {boolean} `true` for a light square.
 * @example
 * isLightSquare('a1'); // false
 * isLightSquare('h1'); // true
 */
export function isLightSquare(square) {
  const fileIndex = BOARD_FILES.indexOf(square[0]);
  return (fileIndex + Number(square[1])) % SQUARE_SHADE_COUNT === 0;
}

/**
 * Keeps a column or a row inside the board.
 *
 * @param {number} value The column or the row, which may be off the board.
 * @returns {number} The value, moved back to the nearest edge when it is off the board.
 */
function clampToBoard(value) {
  return Math.min(Math.max(value, 0), BOARD_SIZE - 1);
}

/**
 * Returns the square that a navigation key moves the focus to, as the board is shown: the arrows
 * move one square, Home and End reach the left and right columns, PageUp and PageDown the top and
 * bottom rows.
 *
 * @param {object} params
 * @param {string} params.square The focused square.
 * @param {KeyboardEvent | { key: string }} params.event The keyboard event.
 * @param {'white' | 'black'} params.orientation The side shown at the bottom.
 * @returns {string | null} The square to focus, the same one at an edge, or `null` for a key that
 *   is not a navigation key, a key pressed with a modifier of a shortcut, or a value that is not a
 *   square.
 * @example
 * getNextSquare({ square: 'e2', event: { key: 'ArrowUp' }, orientation: 'white' }); // 'e3'
 * getNextSquare({ square: 'e2', event: { key: 'ArrowUp' }, orientation: 'black' }); // 'e1'
 */
export function getNextSquare({ square, event, orientation }) {
  const { key } = event;
  const isNavigationKey = typeof key === 'string' && Object.hasOwn(NAVIGATION_STEPS, key);
  const isShortcut = SHORTCUT_MODIFIERS.some((modifier) => event[modifier] === true);
  if (!isSquare(square) || !isNavigationKey || isShortcut) return null;

  const step = NAVIGATION_STEPS[key];
  const position = getDisplayPosition({ square, orientation });
  const column = clampToBoard(position.column + step.column);
  const row = clampToBoard(position.row + step.row);
  return getSquareAt({ column, row, orientation });
}

/**
 * Returns the classes of the coordinate of a square, which keep 4.5:1 on each state of the square:
 * the base class on a light square, plain or highlighted, its `--on-dark` modifier on a plain dark
 * square, and its `--on-dark-lit` modifier on a dark square of the last move or of the selection,
 * which turns pale.
 *
 * @param {object} params
 * @param {boolean} params.isLight Whether the square is light.
 * @param {boolean} params.isHighlighted Whether the last move or the selection highlights it.
 * @returns {string} The classes of bundle.css, separated by a space.
 * @example
 * getCoordinateClassName({ isLight: false, isHighlighted: true }); // 'ec-coord ec-coord--on-dark-lit'
 */
export function getCoordinateClassName({ isLight, isHighlighted }) {
  if (isLight) return COORDINATE_CLASSES.base;
  const modifier = isHighlighted ? COORDINATE_CLASSES.onDarkLit : COORDINATE_CLASSES.onDark;
  return `${COORDINATE_CLASSES.base} ${modifier}`;
}
