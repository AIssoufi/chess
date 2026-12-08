/** The package that holds the font of the pieces, Noto Sans Symbols 2, under the OFL 1.1. */
const FONT_PACKAGE_FOLDER = new URL(
  '../../node_modules/@fontsource/noto-sans-symbols-2/',
  import.meta.url
);

/**
 * The file of the package that draws the chess pieces among 2,700 other symbols: about 380 KB,
 * which the subset reduces to the twelve pieces.
 */
export const SOURCE_FONT_FILE = new URL(
  'files/noto-sans-symbols-2-symbols-400-normal.woff2',
  FONT_PACKAGE_FOLDER
);

/** The license of the font, the SIL Open Font License 1.1, which goes along with the subset. */
export const SOURCE_LICENSE_FILE = new URL('LICENSE', FONT_PACKAGE_FOLDER);

/** The folder of the app that holds the fonts it serves from its own files. */
export const FONTS_FOLDER = new URL('../../src/design-system/fonts/', import.meta.url);

/** The subset, which fonts.css loads and Vite serves under /assets/ with a hash in its name. */
export const SUBSET_FONT_FILE = new URL('noto-sans-symbols-2-pieces.woff2', FONTS_FOLDER);

/** The copy of `SOURCE_LICENSE_FILE` next to the subset. */
export const SUBSET_LICENSE_FILE = new URL('noto-sans-symbols-2-OFL.txt', FONTS_FOLDER);

/**
 * The characters the subset keeps: the twelve chess pieces of Unicode, ♔ (U+2654) to ♟ (U+265F),
 * the same range as the `unicode-range` of its `@font-face` in fonts.css.
 */
export const PIECES_UNICODE_RANGE = 'U+2654-265F';

/** The subsetter of fontTools, which writes WOFF2 once its `woff` extra (Brotli) is installed. */
export const SUBSETTER_COMMAND = 'pyftsubset';

/** How to install `SUBSETTER_COMMAND` when it is missing. */
export const SUBSETTER_INSTALL_HINT =
  "install fontTools with its WOFF2 support: pip install 'fonttools[woff]' (or uv tool install " +
  "'fonttools[woff]'), then run this script again.";

/** The error code of a command that the system cannot find. */
export const COMMAND_NOT_FOUND_CODE = 'ENOENT';
