import { toPieceGlyph } from '../../../utils/pieces.js';

/**
 * The knight of the illustration: the solid glyph of the design system, in its text presentation
 * so that it never turns into an emoji (Board component, Pieces).
 */
export const KNIGHT_GLYPH = toPieceGlyph('knight');

/** The mark of the badge in the corner of the illustration. */
export const BADGE_MARK = '?';

/** The shade of each square of the illustration, row by row: two rows of four, light first. */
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
