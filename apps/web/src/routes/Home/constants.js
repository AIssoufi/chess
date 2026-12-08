/**
 * The solid glyph of each piece type, which the board of the hero and the cards of the game modes
 * draw: the design system draws every piece with the black glyphs of Unicode and gives the white
 * ones their color in CSS (docs/design/system/components/Board).
 */
export const PIECE_GLYPHS = Object.freeze({
  king: '♚',
  queen: '♛',
  rook: '♜',
  bishop: '♝',
  knight: '♞',
  pawn: '♟',
});

/**
 * The variation selector that asks for the text presentation of the character before it, so that
 * no browser draws a piece glyph as an emoji.
 */
export const TEXT_PRESENTATION_SELECTOR = String.fromCodePoint(0xfe0e);

/** The variants of `ec-btn` that the actions of the home take, as the mockup draws them. */
export const ACTION_VARIANTS = Object.freeze({
  primary: 'primary',
  secondary: 'secondary',
});

/** The sizes of `ec-btn` that the actions of the home take: 48 px by default, 52 px for `large`. */
export const ACTION_SIZES = Object.freeze({
  medium: 'medium',
  large: 'large',
});
