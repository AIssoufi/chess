import { fileURLToPath } from 'node:url';
import { cloudflare } from '@cloudflare/vite-plugin';
import { defineConfig } from 'vite';
import { createAppPlugins } from '../web/vite.config.js';

/** The React app of `apps/web`, which the Worker serves: its page is the root of the build. */
const CLIENT_ROOT = fileURLToPath(new URL('../web', import.meta.url));

/**
 * Where `dev` and `preview` keep the local D1 of the accounts: the folder of the Worker, where
 * `pnpm --filter @chess/server db:migrate:local` applies the migrations, rather than the folder of
 * the app, the root of Vite.
 */
const LOCAL_STATE_DIRECTORY = fileURLToPath(new URL('.wrangler/state', import.meta.url));

/**
 * Vite config of the Worker: the Cloudflare plugin builds the React app of `CLIENT_ROOT`, with the
 * plugins of its own config, as the static assets, and the Worker entry beside it, into `dist/`,
 * and runs both in workerd in `dev` and `preview`; only `preview` sends the headers of `_headers`,
 * as Cloudflare does. The plugin of the app that makes its own preview send them is left out.
 */
export default defineConfig({
  root: CLIENT_ROOT,
  build: {
    outDir: fileURLToPath(new URL('dist', import.meta.url)),
    // Vite only empties an outDir inside its root by default, and the app is the root.
    emptyOutDir: true,
  },
  plugins: [
    ...createAppPlugins(),
    cloudflare({
      configPath: fileURLToPath(new URL('wrangler.jsonc', import.meta.url)),
      persistState: { path: LOCAL_STATE_DIRECTORY },
    }),
  ],
});
