import { writeFile } from 'node:fs/promises';
import { BUNDLE_CSS_FILE, TOKENS_CSS_FILE } from './constants.js';
import { renderDesignSystem } from './render.js';

// Writes the app's tokens.css and bundle.css again from docs/design/, after a change of
// tokens.json or of the design system's bundle.css: `pnpm --filter @chess/web design-system`.
// test/design-system.test.js fails while they differ from their sources.
const { tokensCss, bundleCss } = await renderDesignSystem();
await writeFile(TOKENS_CSS_FILE, tokensCss);
await writeFile(BUNDLE_CSS_FILE, bundleCss);
