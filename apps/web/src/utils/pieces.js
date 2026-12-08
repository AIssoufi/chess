import { PIECE_GLYPHS, TEXT_PRESENTATION_SELECTOR } from '../constants/pieces.js';

/**
 * Gives the glyph that draws a piece type, in its text presentation.
 *
 * @param {unknown} type A piece type, such as `'knight'`.
 * @returns {string} The glyph followed by the text presentation selector, or an empty string for a
 *   value that is not a piece type.
 * @example
 * toPieceGlyph('knight'); // '♞' and U+FE0E
 * toPieceGlyph('dragon'); // ''
 */
export function toPieceGlyph(type) {
  // An own key only: an inherited one, such as "toString", is no piece type
  const isPieceType = typeof type === 'string' && Object.hasOwn(PIECE_GLYPHS, type);
  if (!isPieceType) return '';
  return `${PIECE_GLYPHS[type]}${TEXT_PRESENTATION_SELECTOR}`;
}
