import { THEME_ATTRIBUTE } from '../../src/design-system/theme/constants.js';

/** The design tokens, the single source of every value of the design system. */
export const TOKENS_SOURCE_FILE = new URL('../../../../docs/design/tokens.json', import.meta.url);

/** The `ec-` classes of the design system, which the app takes as they are. */
export const BUNDLE_SOURCE_FILE = new URL(
  '../../../../docs/design/system/bundle.css',
  import.meta.url
);

/** The folder of the app that holds its copy of the design system. */
export const DESIGN_SYSTEM_FOLDER = new URL('../../src/design-system/', import.meta.url);

/** The custom properties of the app, generated from `TOKENS_SOURCE_FILE`. */
export const TOKENS_CSS_FILE = new URL('tokens.css', DESIGN_SYSTEM_FOLDER);

/** The app's copy of `BUNDLE_SOURCE_FILE`. */
export const BUNDLE_CSS_FILE = new URL('bundle.css', DESIGN_SYSTEM_FOLDER);

/** The command that writes `TOKENS_CSS_FILE` and `BUNDLE_CSS_FILE` again from their sources. */
export const SYNC_COMMAND = 'pnpm --filter @chess/web design-system';

/** The comment at the top of `TOKENS_CSS_FILE`, which says where it comes from. */
export const TOKENS_CSS_HEADER = `/*
 * Generated from docs/design/tokens.json by \`${SYNC_COMMAND}\`:
 * never edit it by hand. The dark theme is the default; the light theme applies with
 * data-theme="light" on <html>, and on a light device until the app sets data-theme, so that the
 * first paint never shows the dark theme there.
 * Each style of the type scale gives a font shorthand, --type-<style>, which sets its line height
 * with its size, and its letter spacing, --type-<style>-letter-spacing.
 * A board other than the default one replaces the board colors with data-board on <html>, in
 * both themes.
 */`;

/** The selector of the custom properties that both themes share. */
export const ROOT_SELECTOR = ':root';

/** The root element before the app sets its theme, as the stylesheet applies before the script. */
export const UNTHEMED_ROOT_SELECTOR = `${ROOT_SELECTOR}:not([${THEME_ATTRIBUTE}])`;

/** The indentation of a rule inside an `@media` block, before Prettier formats the stylesheet. */
export const NESTED_INDENT = '  ';

/** The letter spacing of a type style for which tokens.json gives none. */
export const DEFAULT_LETTER_SPACING = 'normal';

/**
 * Where tokens.json lists the tokens that both themes share, as paths of keys, in the order of the
 * reference `docs/design/system/tokens.css`.
 */
export const SHARED_TOKEN_PATHS = Object.freeze([
  ['spacing', 'tokens'],
  ['radius', 'tokens'],
  ['size', 'tokens'],
]);

/** Where tokens.json lists the tokens that have a value per theme, in the order of the reference. */
export const THEMED_TOKEN_PATHS = Object.freeze([
  ['color', 'tokens'],
  ['shadow', 'tokens'],
]);

/** Where tokens.json lists its themes, each with its `id`, the value of `data-theme`. */
export const THEMES_PATH = Object.freeze(['color', 'themes']);

/** Where tokens.json lists its colors, those of the board among them. */
export const COLOR_TOKENS_PATH = Object.freeze(['color', 'tokens']);

/**
 * Where tokens.json lists the boards that a player may pick besides the default one, each with its
 * `id`, the value of `BOARD_ATTRIBUTE`, and the board colors it replaces (deviation #337).
 */
export const BOARDS_PATH = Object.freeze(['color', 'boards']);

/** The start of the name of each color of the board, the only colors that a board replaces. */
export const BOARD_TOKEN_PREFIX = 'board-';

/** The attribute of `<html>` that picks a board, which no screen sets yet. */
export const BOARD_ATTRIBUTE = 'data-board';

/**
 * The name of a token, of a font family, of a theme or of a type style, which becomes part of a
 * custom property name or of a selector: lowercase letters and digits, joined by single hyphens.
 */
export const TOKEN_NAME_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Where tokens.json gives the font stack of each family. */
export const FAMILIES_PATH = Object.freeze(['type', 'families']);

/** Where tokens.json lists the groups of its type scale. */
export const TYPE_GROUPS_PATH = Object.freeze(['type', 'groups']);
