import { BOARD_SIZE } from '@chess/rules';
import { STANDARD_EASING } from '../../design-system/motion/constants.js';

/** What screen readers call the board. */
export const BOARD_LABEL = 'Échiquier';

/**
 * How each navigation key moves the focus on the screen, in columns and rows of the board as it
 * is shown, down and right being positive. A step that leaves the board stops at its edge, so the
 * arrows move one square and the other keys reach an edge.
 */
export const NAVIGATION_STEPS = Object.freeze({
  ArrowUp: Object.freeze({ column: 0, row: -1 }),
  ArrowDown: Object.freeze({ column: 0, row: 1 }),
  ArrowLeft: Object.freeze({ column: -1, row: 0 }),
  ArrowRight: Object.freeze({ column: 1, row: 0 }),
  Home: Object.freeze({ column: -BOARD_SIZE, row: 0 }),
  End: Object.freeze({ column: BOARD_SIZE, row: 0 }),
  PageUp: Object.freeze({ column: 0, row: -BOARD_SIZE }),
  PageDown: Object.freeze({ column: 0, row: BOARD_SIZE }),
});

/**
 * The modifiers of a keyboard event that make a key a shortcut of the browser or the system, such
 * as Alt+Left to go back, which the board leaves alone.
 */
export const SHORTCUT_MODIFIERS = Object.freeze(['altKey', 'ctrlKey', 'metaKey']);

/** The row, from the top, whose squares show their file letter in a corner: the bottom one. */
export const FILE_ROW = BOARD_SIZE - 1;

/** The column, from the left, whose squares show their rank number in a corner: the left one. */
export const RANK_COLUMN = 0;

/** The square that the Tab key reaches first, by the side shown at the bottom. */
export const DEFAULT_ACTIVE_SQUARE = Object.freeze({ white: 'e2', black: 'e7' });

/**
 * The slide of a moved piece (docs/design/system/README.md, Animations): 220 ms on the easing of
 * the design system, with a bounce of 4 px on arrival.
 */
export const MOVE_ANIMATION = Object.freeze({
  durationMs: 220,
  easing: STANDARD_EASING,
  bouncePx: 4,
  arrivalOffset: 0.75,
  bounceOffset: 0.88,
});

/**
 * The jump of the rook of a castling: 320 ms, 80 ms after the king, in an arc half a square high.
 */
export const CASTLING_ROOK_ANIMATION = Object.freeze({
  durationMs: 320,
  delayMs: 80,
  arcHeightInSquares: 0.5,
  arcOffset: 0.5,
});

/** The fade that replaces every animation when the page reduces its motion. */
export const FADE_ANIMATION = Object.freeze({ durationMs: 150, easing: 'linear' });

/**
 * The classes of bundle.css that color a coordinate at 4.5:1 on its square (deviation #310): the
 * base class on a light square, and a modifier on a dark one, plain or highlighted.
 */
export const COORDINATE_CLASSES = Object.freeze({
  base: 'ec-coord',
  onDark: 'ec-coord--on-dark',
  onDarkLit: 'ec-coord--on-dark-lit',
});

/** The squares whose piece the player may drag when the board is given none. */
export const NO_SQUARES = Object.freeze([]);

/**
 * The popover state that lifts a piece into the top layer of the page while the player drags it
 * (deviation #395): a manual popover, which neither a click elsewhere nor Escape closes.
 */
export const LIFTED_PIECE_POPOVER = 'manual';

/** The properties that lay a lifted piece over the box of its square, set by the script. */
export const LIFTED_PIECE_BOX_PROPERTIES = Object.freeze(['top', 'left', 'width', 'height']);
