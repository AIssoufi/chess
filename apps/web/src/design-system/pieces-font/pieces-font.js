import { preload } from 'react-dom';
import { PIECES_FONT_PRELOAD_OPTIONS, PIECES_FONT_URL } from './constants.js';

/**
 * Asks the browser for the font of the chess pieces before the board lays out its glyphs, with a
 * `<link rel="preload">` that React adds to the head of the page once, whatever the number of
 * calls. A component that shows a board calls it while it renders, so that only the screens with a
 * board preload the font; any other text of the pieces still loads it through fonts.css.
 *
 * @returns {void}
 */
export function preloadPiecesFont() {
  preload(PIECES_FONT_URL, PIECES_FONT_PRELOAD_OPTIONS);
}
