import piecesFontUrl from '../fonts/noto-sans-symbols-2-pieces.woff2?url';

/**
 * The address of the font of the chess pieces, the file that the `@font-face` of fonts.css loads:
 * under /assets/ with a hash in its name once built.
 */
export const PIECES_FONT_URL = piecesFontUrl;

/**
 * How the screens that show a board preload `PIECES_FONT_URL`: as a WOFF2 font, which React asks
 * for in CORS mode, as the browser loads the fonts of a stylesheet, so that the face reuses it.
 */
export const PIECES_FONT_PRELOAD_OPTIONS = Object.freeze({ as: 'font', type: 'font/woff2' });
