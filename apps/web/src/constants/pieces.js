import { bishop, king, knight, pawn, queen, rook } from '@chess/rules';

/**
 * The solid glyph of each piece type, which every piece of the app is drawn with, such as those of
 * the board of the hero, of the cards of the game modes and of the picture of the not-found
 * screen: the design system draws every piece with the black glyphs of Unicode and gives the white
 * ones their color in CSS (docs/design/system/components/Board). The glyphs come from the pieces
 * of `@chess/rules`, which hold the symbol of each piece.
 */
export const PIECE_GLYPHS = Object.freeze({
  king: king.piece.black,
  queen: queen.piece.black,
  rook: rook.piece.black,
  bishop: bishop.piece.black,
  knight: knight.piece.black,
  pawn: pawn.piece.black,
});

/**
 * The variation selector that asks for the text presentation of the character before it, so that
 * no browser draws a piece glyph as an emoji.
 */
export const TEXT_PRESENTATION_SELECTOR = String.fromCodePoint(0xfe0e);
