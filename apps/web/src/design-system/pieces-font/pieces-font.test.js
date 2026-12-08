// React DOM sends `preload` to the page once its client is loaded, as in the app.
import 'react-dom/client';
import { describe, expect, it } from 'vitest';
import { PIECES_FONT_URL } from './constants.js';
import { preloadPiecesFont } from './pieces-font.js';

/** Lists the fonts that the head of the page preloads. */
function readFontPreloads() {
  return [...document.head.querySelectorAll('link[rel="preload"][as="font"]')];
}

describe('PIECES_FONT_URL', () => {
  it('is the subset of the pieces of Noto Sans Symbols 2', () => {
    expect(PIECES_FONT_URL).toMatch(/\/noto-sans-symbols-2-pieces\.woff2$/);
  });
});

describe('preloadPiecesFont', () => {
  it('preloads the font of the pieces as a WOFF2 font asked for with CORS, as by fonts.css', () => {
    preloadPiecesFont();

    const [preload] = readFontPreloads();
    expect(preload.getAttribute('href')).toBe(PIECES_FONT_URL);
    expect(preload.getAttribute('type')).toBe('font/woff2');
    expect(preload.getAttribute('crossorigin')).toBe('');
  });

  it('preloads it once, however many boards call it', () => {
    preloadPiecesFont();
    preloadPiecesFont();
    preloadPiecesFont();

    expect(readFontPreloads()).toHaveLength(1);
  });
});
