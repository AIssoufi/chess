import { DEFAULT_THEME, THEMES } from '../../../src/design-system/theme/constants.js';
import {
  BOARD_TOKEN_PREFIX,
  BOARDS_PATH,
  COLOR_TOKENS_PATH,
  DEFAULT_LETTER_SPACING,
  FAMILIES_PATH,
  THEMES_PATH,
  TOKEN_NAME_PATTERN,
  TYPE_GROUPS_PATH,
} from '../constants.js';

/**
 * A custom property: its name, with the two leading hyphens, and its value.
 *
 * @typedef {[name: string, value: string]} Declaration
 */

/**
 * Stops the generation on a tokens.json that the generator cannot read, rather than writing a
 * tokens.css that lacks some of its values.
 *
 * @param {string} message What is wrong, and where.
 * @returns {never}
 * @throws {Error} Always.
 */
function fail(message) {
  throw new Error(`tokens.json: ${message}`);
}

/**
 * Tells whether a value can be part of a custom property name or of a selector.
 *
 * @param {unknown} value Any value.
 * @returns {boolean} Whether it is a lowercase name of letters and digits joined by hyphens.
 */
export function isTokenName(value) {
  return typeof value === 'string' && TOKEN_NAME_PATTERN.test(value);
}

/**
 * Tells whether a value can be written as the value of a custom property.
 *
 * @param {unknown} value Any value.
 * @returns {boolean} Whether it is a text that is not blank, or a finite number.
 */
export function isTokenValue(value) {
  const isFilledText = typeof value === 'string' && value.trim() !== '';
  return isFilledText || Number.isFinite(value);
}

/**
 * Reads a value of tokens.json by its path of keys.
 *
 * @param {object} params
 * @param {unknown} params.tokens The content of tokens.json.
 * @param {readonly string[]} params.path The keys that lead to the value.
 * @returns {unknown} The value, or `undefined` when a key is missing on the way.
 */
function readPath({ tokens, path }) {
  return path.reduce((value, key) => value?.[key], tokens);
}

/**
 * Reads a list of tokens.json by its path of keys.
 *
 * @param {object} params
 * @param {unknown} params.tokens The content of tokens.json.
 * @param {readonly string[]} params.path The keys that lead to the list.
 * @returns {unknown[]} The list.
 * @throws {Error} When there is no list at that path.
 */
function readList({ tokens, path }) {
  const list = readPath({ tokens, path });
  if (!Array.isArray(list)) fail(`no list at ${path.join('.')}`);
  return list;
}

/**
 * Checks a name of tokens.json before it becomes part of a custom property name or a selector.
 *
 * @param {object} params
 * @param {unknown} params.name The name.
 * @param {string} params.where Where tokens.json holds it, for the error.
 * @returns {string} The name.
 * @throws {Error} When it is not a lowercase name of letters and digits joined by hyphens.
 */
function checkName({ name, where }) {
  if (!isTokenName(name)) fail(`${JSON.stringify(name)} is not a valid name, in ${where}`);
  return name;
}

/**
 * Checks a value of tokens.json before it becomes the value of a custom property.
 *
 * @param {object} params
 * @param {unknown} params.value The value.
 * @param {string} params.where Where tokens.json holds it, for the error.
 * @returns {string} The value, as text.
 * @throws {Error} When it is neither a text that is not blank nor a finite number.
 */
function checkValue({ value, where }) {
  if (!isTokenValue(value)) fail(`${where} has no value`);
  return String(value);
}

/**
 * Gives the custom properties of the font families: `--font-<family>`, the font stack.
 *
 * @param {unknown} tokens The content of tokens.json.
 * @returns {Declaration[]} The custom properties, in the order of tokens.json.
 * @throws {Error} When tokens.json gives no families, or a family a bad name or no stack.
 */
export function readFamilyDeclarations(tokens) {
  const families = readPath({ tokens, path: FAMILIES_PATH });
  const isRecord = typeof families === 'object' && families !== null && !Array.isArray(families);
  if (!isRecord) fail(`no families at ${FAMILIES_PATH.join('.')}`);

  return Object.entries(families).map(([family, stack]) => {
    const where = `${FAMILIES_PATH.join('.')}.${family}`;
    checkName({ name: family, where });
    return [`--font-${family}`, checkValue({ value: stack, where })];
  });
}

/**
 * Gives the custom properties of a list of tokens of tokens.json: `--<name>` and its value, or the
 * value of one theme for a themed list.
 *
 * @param {object} params
 * @param {unknown} params.tokens The content of tokens.json.
 * @param {readonly string[]} params.path The keys that lead to the list.
 * @param {string} [params.theme] The theme whose value to take, for a list of themed tokens.
 * @returns {Declaration[]} The custom properties, in the order of the list.
 * @throws {Error} When there is no list, or a token has a bad name or no value for the theme.
 */
export function readTokenDeclarations({ tokens, path, theme }) {
  return readList({ tokens, path }).map((token, index) => {
    const name = checkName({ name: token?.name, where: `${path.join('.')}[${index}]` });
    const isThemed = theme !== undefined;
    const value = isThemed ? token.value?.[theme] : token.value;
    const where = isThemed ? `${name} (${theme} theme)` : name;
    return [`--${name}`, checkValue({ value, where })];
  });
}

/**
 * Gives the custom properties of the type scale: for each style, `--type-<style>`, a `font`
 * shorthand of its weight, its size, its line height and the variable of its family, and
 * `--type-<style>-letter-spacing`, `normal` when tokens.json gives none.
 *
 * @param {unknown} tokens The content of tokens.json.
 * @returns {Declaration[]} The custom properties, style by style, in the order of tokens.json.
 * @throws {Error} When a group names a family that tokens.json does not give, or a style lacks a
 *   name, a weight, a size or a line height.
 */
export function readTypeDeclarations(tokens) {
  const families = new Set(readFamilyDeclarations(tokens).map(([name]) => name));

  return readList({ tokens, path: TYPE_GROUPS_PATH }).flatMap((group, groupIndex) => {
    const groupPath = `${TYPE_GROUPS_PATH.join('.')}[${groupIndex}]`;
    const familyVariable = `--font-${group?.family}`;
    if (!families.has(familyVariable)) fail(`${groupPath} names no known family`);

    return readList({ tokens: group, path: ['styles'] }).flatMap((style, styleIndex) => {
      const name = checkName({ name: style?.name, where: `${groupPath}.styles[${styleIndex}]` });
      const weight = checkValue({ value: style.fontWeight, where: `${name} (fontWeight)` });
      const size = checkValue({ value: style.fontSize, where: `${name} (fontSize)` });
      const lineHeight = checkValue({ value: style.lineHeight, where: `${name} (lineHeight)` });
      const hasLetterSpacing = style.letterSpacing !== undefined;
      const letterSpacing = hasLetterSpacing
        ? checkValue({ value: style.letterSpacing, where: `${name} (letterSpacing)` })
        : DEFAULT_LETTER_SPACING;
      return [
        [`--type-${name}`, `${weight} ${size}/${lineHeight} var(${familyVariable})`],
        [`--type-${name}-letter-spacing`, letterSpacing],
      ];
    });
  });
}

/**
 * Gives the ids of the themes of tokens.json, the default theme of the app first.
 *
 * @param {unknown} tokens The content of tokens.json.
 * @returns {string[]} The ids.
 * @throws {Error} When a theme has a bad id, or one of the two themes of the app is missing.
 */
export function readThemes(tokens) {
  const themes = readList({ tokens, path: THEMES_PATH }).map((theme, index) =>
    checkName({ name: theme?.id, where: `${THEMES_PATH.join('.')}[${index}]` })
  );
  const missingTheme = Object.values(THEMES).find((theme) => !themes.includes(theme));
  if (missingTheme !== undefined) fail(`no ${missingTheme} theme, which the app shows`);
  return [DEFAULT_THEME, ...themes.filter((theme) => theme !== DEFAULT_THEME)];
}

/**
 * A board that a player may pick besides the default one.
 *
 * @typedef {object} BoardSet
 * @property {string} id Its id, the value of `data-board` on `<html>`.
 * @property {Declaration[]} declarations The board colors it gives in place of those of the
 *   themes, the same in both themes.
 */

/**
 * Gives the boards of tokens.json that a player may pick besides the default one, each with the
 * board colors it replaces (deviation #337). A board only gives colors that `color.tokens` names,
 * starting with `board-`, so that no component needs a name of its own; a tokens.json without
 * boards gives none.
 *
 * @param {unknown} tokens The content of tokens.json.
 * @returns {BoardSet[]} The boards, in the order of tokens.json.
 * @throws {Error} When a board has a bad id or no list of tokens, or a token of a board is not a
 *   board color of `color.tokens` or has no value.
 * @example
 * readBoards({ color: { tokens: [{ name: 'board-light' }], boards: [] } }); // []
 */
export function readBoards(tokens) {
  if (readPath({ tokens, path: BOARDS_PATH }) === undefined) return [];
  const boardColors = readList({ tokens, path: COLOR_TOKENS_PATH })
    .map((token) => token?.name)
    .filter((name) => isTokenName(name) && name.startsWith(BOARD_TOKEN_PREFIX));
  return readList({ tokens, path: BOARDS_PATH }).map((board, index) => {
    const where = `${BOARDS_PATH.join('.')}[${index}]`;
    const id = checkName({ name: board?.id, where });
    if (!Array.isArray(board.tokens)) fail(`no list of tokens in the ${id} board`);
    const declarations = board.tokens.map((token, tokenIndex) => {
      const name = checkName({ name: token?.name, where: `${where}.tokens[${tokenIndex}]` });
      const isBoardColor = boardColors.includes(name);
      if (!isBoardColor) fail(`${name} of the ${id} board is not a board color of color.tokens`);
      return [`--${name}`, checkValue({ value: token.value, where: `${name} (${id} board)` })];
    });
    return { id, declarations };
  });
}
