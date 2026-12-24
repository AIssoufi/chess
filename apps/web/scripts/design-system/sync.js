import { writeFile } from 'node:fs/promises';
import { TOKENS_CSS_FILE } from './constants.js';
import { renderTokensCss } from './render.js';

// Writes the app's tokens.css again after a change of tokens.json, which lies beside it:
// `pnpm --filter @chess/web design-system`. test/design-system.test.js fails while they differ.
await writeFile(TOKENS_CSS_FILE, await renderTokensCss());
