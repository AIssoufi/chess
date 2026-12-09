import { LIFTED_PIECE_BOX_PROPERTIES, LIFTED_PIECE_POPOVER } from '../constants.js';

/**
 * Finds the square of the glyph of a piece.
 *
 * @param {HTMLElement | null | undefined} piece The glyph of the piece.
 * @returns {HTMLElement | null} Its square, or `null` for a glyph outside every square.
 */
function findSquare(piece) {
  return piece?.closest?.('[data-square]') ?? null;
}

/**
 * Tells whether the glyph of a piece is lifted into the top layer of the page.
 *
 * @param {HTMLElement | null | undefined} piece The glyph of the piece.
 * @returns {boolean} `true` while it is lifted; `false` without a glyph.
 */
export function isPieceLifted(piece) {
  return piece?.hasAttribute?.('popover') === true;
}

/**
 * Lays a lifted piece over the box that its square holds on the screen now, such as after the
 * page scrolled: the stylesheet then centers its glyph there. A piece that is not lifted stays
 * as it is.
 *
 * @param {HTMLElement | null | undefined} piece The glyph of the piece.
 */
export function placeLiftedPiece(piece) {
  const square = findSquare(piece);
  const canPlace = isPieceLifted(piece) && square !== null;
  if (!canPlace) return;
  const box = square.getBoundingClientRect();
  for (const property of LIFTED_PIECE_BOX_PROPERTIES) {
    piece.style.setProperty(property, `${box[property]}px`);
  }
}

/**
 * Lifts the glyph of a piece into the top layer of the page, through the Popover API, over its
 * square: it then shows above the board, its rounded corners, the panel and every other layer of
 * the page, and can follow the pointer over the whole window (deviation #395). Where the browser
 * has no popovers, the piece stays in the board, cut at its edge.
 *
 * @param {HTMLElement | null | undefined} piece The glyph of the piece, in its square.
 * @example
 * liftPiece(piece);
 * piece.style.setProperty('translate', '120px -40px'); // 120 px right of its square, 40 px up
 * lowerPiece(piece);
 */
export function liftPiece(piece) {
  const supportsPopovers = typeof piece?.showPopover === 'function';
  const canLift = supportsPopovers && findSquare(piece) !== null && !isPieceLifted(piece);
  if (!canLift) return;
  piece.setAttribute('popover', LIFTED_PIECE_POPOVER);
  try {
    piece.showPopover();
  } catch {
    // A glyph that the browser refuses to show, such as one out of the page, stays in the board.
    piece.removeAttribute('popover');
    return;
  }
  placeLiftedPiece(piece);
}

/**
 * Puts a lifted piece back in the board, on its square, under the control of the stylesheet:
 * removing its popover attribute closes the popover. A piece that is not lifted stays as it is.
 *
 * @param {HTMLElement | null | undefined} piece The glyph of the piece.
 */
export function lowerPiece(piece) {
  if (!isPieceLifted(piece)) return;
  piece.removeAttribute('popover');
  for (const property of LIFTED_PIECE_BOX_PROPERTIES) piece.style.removeProperty(property);
}
