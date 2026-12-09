import { toPieceGlyph } from '../../../utils/pieces.js';

/**
 * The king of the picture: the solid glyph of the king of `@chess/rules`, in its text presentation,
 * which the design system colors as a black piece (Board component, Pieces).
 */
export const KING_GLYPH = toPieceGlyph('king');

/**
 * The shade of each square of the picture, row by row: two rows of four, light first, as the
 * « Hors ligne » artboard draws them.
 */
export const SQUARE_SHADES = Object.freeze([
  'light',
  'dark',
  'light',
  'dark',
  'dark',
  'light',
  'dark',
  'light',
]);
