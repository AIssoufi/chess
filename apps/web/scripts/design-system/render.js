import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { format, resolveConfig } from 'prettier';
import { TOKENS_CSS_FILE, TOKENS_SOURCE_FILE } from './constants.js';
import { buildTokensCss } from './utils/css.js';

/**
 * Formats a stylesheet of the app as `pnpm format` would, with the Prettier config of the
 * repository, so that the generated file passes `pnpm format:check`.
 *
 * @param {object} params
 * @param {string} params.css The stylesheet.
 * @param {URL} params.file The file it is written to, which picks the Prettier config and parser.
 * @returns {Promise<string>} The formatted stylesheet.
 */
export async function formatCss({ css, file }) {
  const filepath = fileURLToPath(file);
  const config = await resolveConfig(filepath);
  return format(css, { ...config, filepath });
}

/**
 * Gives the `tokens.css` of the app, generated from tokens.json and formatted.
 *
 * @returns {Promise<string>} The content of the stylesheet.
 * @throws {Error} When tokens.json cannot be read, or lacks what tokens.css needs.
 */
export async function renderTokensCss() {
  const tokens = JSON.parse(await readFile(TOKENS_SOURCE_FILE, 'utf8'));
  return formatCss({ css: buildTokensCss(tokens), file: TOKENS_CSS_FILE });
}
