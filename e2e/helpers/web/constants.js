import { PREVIEW_HOST } from '../server/constants.js';

/**
 * The address of the preview server of the React app, on the port that `playwright.config.js`
 * picks and shares with the workers through `E2E_WEB_PORT`.
 */
export const WEB_BASE_URL = `http://${PREVIEW_HOST}:${process.env.E2E_WEB_PORT}/`;

/** A path that no route of the app matches, which shows its not-found screen. */
export const UNKNOWN_PATH_SAMPLE = '/salon';

/**
 * The appearances that Playwright gives the device, each with the theme that the app shows for it
 * on a first visit. A device that states nothing is left out: browsers then match the light scheme,
 * as under `colorScheme: 'no-preference'`, so only the unit tests reach the dark default.
 */
export const DEVICE_THEMES = Object.freeze([
  { colorScheme: 'light', theme: 'light' },
  { colorScheme: 'dark', theme: 'dark' },
]);

/** The computed `line-height` of a text that the browser lays out with the default of its font. */
export const DEFAULT_LINE_HEIGHT = 'normal';

/** The folder of the site where Vite puts the files of a build, the fonts among them. */
export const ASSETS_PATH = '/assets/';

/** The Playwright resource type of a font request. */
export const FONT_RESOURCE_TYPE = 'font';

/** A font family name between quotes, the name in the second group. */
export const QUOTED_FAMILY_PATTERN = /^(['"])(.*)\1$/;

/**
 * The elements whose texts WCAG 1.4.3 (Contrast Minimum) leaves out: an inactive control, such as
 * a disabled button, a picture, such as the board of the home, whose glyphs and coordinates are
 * part of the drawing, and a decoration hidden from assistive technologies, such as the lost
 * knight of the not-found screen.
 */
export const CONTRAST_EXEMPT_SELECTOR = ':disabled, [role="img"], [aria-hidden="true"]';

/**
 * The texts hidden from assistive technologies that players still read, which keep the 4.5:1 of
 * WCAG AA all the same: the coordinates of the game board, since a player names a square by them
 * while screen readers read the name of each square instead (deviation #310).
 */
export const CONTRAST_CHECKED_SELECTOR = '.board__coordinate';

/**
 * The font of the chess pieces, which the site serves from its own files (#326): its family, the
 * first of `--font-pieces`, and the path of its file in a build, with the hash that Vite gives it.
 */
export const PIECES_FONT = Object.freeze({
  family: 'Noto Sans Symbols 2',
  pathPattern: /^\/assets\/noto-sans-symbols-2-pieces-[\w-]+\.woff2$/,
});

/** The first and the last code points of the chess pieces of Unicode, ♔ (U+2654) and ♟ (U+265F). */
export const PIECE_CODE_POINTS = Object.freeze({ first: 0x2654, last: 0x265f });

/** The style, the width and the offset of the focus ring of the design system. */
export const FOCUS_RING = Object.freeze({ style: 'solid', width: '2px', offset: '2px' });

/**
 * The key that moves the focus to the next element of the page, by browser, links and buttons
 * included: Safari, and so WebKit, skips them on Tab alone, and reaches them on Option+Tab.
 */
export const NEXT_ELEMENT_KEYS = Object.freeze({ webkit: 'Alt+Tab' });

/** The key that moves the focus to the next element in the other browsers. */
export const DEFAULT_NEXT_ELEMENT_KEY = 'Tab';
