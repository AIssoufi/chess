import { fileURLToPath } from 'node:url';
import { cloudflare } from '@cloudflare/vite-plugin';
import { defineConfig } from 'vite';

/** The page that the Worker serves: the current game, until the React app replaces it. */
const CLIENT_ROOT = fileURLToPath(new URL('../../app', import.meta.url));

/**
 * Vite config of the Worker: the Cloudflare plugin builds the page of `CLIENT_ROOT` as the static
 * assets and the Worker entry beside it, into `dist/`, and runs both in workerd in `dev` and
 * `preview`; only `preview` sends the headers of `_headers`, as Cloudflare does.
 */
export default defineConfig({
  root: CLIENT_ROOT,
  build: {
    outDir: fileURLToPath(new URL('dist', import.meta.url)),
    // Vite only empties an outDir inside its root by default, and the page is the root.
    emptyOutDir: true,
  },
  plugins: [cloudflare({ configPath: fileURLToPath(new URL('wrangler.jsonc', import.meta.url)) })],
});
