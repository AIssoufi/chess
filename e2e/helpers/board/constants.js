/** How far a measured edge or size may stray from its expected value, in CSS pixels: subpixels. */
export const GRID_TOLERANCE_PX = 1;

/** The squares of a board. */
export const SQUARE_COUNT = 64;

/** The largest white piece whose outline goes under its fill, in CSS pixels (#524). */
export const SMALL_PIECE_MAX_SIZE_PX = 40;

/**
 * The computed `paint-order` of a piece, by the place of its outline: under the fill, which a
 * browser may write without the layers that come next in their usual order, or over it, the
 * default.
 */
export const OUTLINE_PAINT_ORDERS = Object.freeze({ underFill: /^stroke/, overFill: 'normal' });
