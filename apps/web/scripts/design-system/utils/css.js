import {
  DEFAULT_THEME,
  LIGHT_SCHEME_QUERY,
  THEME_ATTRIBUTE,
  THEMES,
} from '../../../src/design-system/theme/constants.js';
import {
  BOARD_ATTRIBUTE,
  NESTED_INDENT,
  ROOT_SELECTOR,
  SHARED_TOKEN_PATHS,
  THEMED_TOKEN_PATHS,
  TOKENS_CSS_HEADER,
  UNTHEMED_ROOT_SELECTOR,
} from '../constants.js';
import {
  readBoards,
  readFamilyDeclarations,
  readThemes,
  readTokenDeclarations,
  readTypeDeclarations,
} from './tokens.js';

/** @typedef {import('./tokens.js').Declaration} Declaration */

/**
 * Gives the selector of the custom properties of a theme: `data-theme` set to it, and also the
 * root element for the default theme, which applies before any `data-theme` is set.
 *
 * @param {string} theme The id of the theme.
 * @returns {string} The selector, one per line.
 */
export function toThemeSelector(theme) {
  const themeSelector = `[${THEME_ATTRIBUTE}='${theme}']`;
  return theme === DEFAULT_THEME ? `${ROOT_SELECTOR},\n${themeSelector}` : themeSelector;
}

/**
 * Gives the selector of the board colors of a board: the root element with `data-board` set to
 * it, which outweighs the rules of the themes, that of a light device before the app included.
 *
 * @param {string} board The id of the board.
 * @returns {string} The selector.
 */
export function toBoardSelector(board) {
  return `${ROOT_SELECTOR}[${BOARD_ATTRIBUTE}='${board}']`;
}

/**
 * Writes a CSS rule of custom properties, one per line.
 *
 * @param {object} params
 * @param {string} params.selector The selector.
 * @param {Declaration[]} params.declarations The custom properties.
 * @returns {string} The rule.
 */
export function buildRule({ selector, declarations }) {
  const lines = declarations.map(([name, value]) => `  ${name}: ${value};`);
  return [`${selector} {`, ...lines, '}'].join('\n');
}

/**
 * Writes a CSS rule inside an `@media` block, which applies it only when its query matches.
 *
 * @param {object} params
 * @param {string} params.query The media query, such as `(prefers-color-scheme: light)`.
 * @param {string} params.rule The rule, as `buildRule` writes it.
 * @returns {string} The `@media` block.
 */
export function buildMediaRule({ query, rule }) {
  const lines = rule.split('\n').map((line) => `${NESTED_INDENT}${line}`);
  return [`@media ${query} {`, ...lines, '}'].join('\n');
}

/**
 * Writes the tokens.css of the app from tokens.json: a block of the custom properties that both
 * themes share, on the root element, then one block per theme, chosen by `data-theme` on `<html>`,
 * then the light theme again for a light device while `<html>` has no `data-theme`: the
 * stylesheet applies before the script of the app sets it, and the first paint must already show
 * the theme of the device. Last come the boards that a player may pick, each chosen by
 * `data-board`, whose colors replace those of the board in both themes. Prettier formats it
 * afterwards.
 *
 * @param {unknown} tokens The content of tokens.json.
 * @returns {string} The stylesheet, ending with a new line.
 * @throws {Error} When tokens.json lacks a list, a name or a value that the stylesheet needs.
 */
export function buildTokensCss(tokens) {
  const sharedDeclarations = [
    ...readFamilyDeclarations(tokens),
    ...SHARED_TOKEN_PATHS.flatMap((path) => readTokenDeclarations({ tokens, path })),
    ...readTypeDeclarations(tokens),
  ];
  const readThemeDeclarations = (theme) =>
    THEMED_TOKEN_PATHS.flatMap((path) => readTokenDeclarations({ tokens, path, theme }));
  const themeRules = readThemes(tokens).map((theme) =>
    buildRule({ selector: toThemeSelector(theme), declarations: readThemeDeclarations(theme) })
  );
  const deviceRule = buildMediaRule({
    query: LIGHT_SCHEME_QUERY,
    rule: buildRule({
      selector: UNTHEMED_ROOT_SELECTOR,
      declarations: readThemeDeclarations(THEMES.light),
    }),
  });
  const boardRules = readBoards(tokens).map(({ id, declarations }) =>
    buildRule({ selector: toBoardSelector(id), declarations })
  );
  const rules = [buildRule({ selector: ROOT_SELECTOR, declarations: sharedDeclarations })];
  return (
    [TOKENS_CSS_HEADER, ...rules, ...themeRules, deviceRule, ...boardRules].join('\n\n') + '\n'
  );
}
