import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { engineFiles } from './scripts/engine/copy.js';
import { previewHeaders } from './scripts/preview-headers/plugin.js';
import { SERVICE_WORKER_FILE } from './src/service-worker/constants.js';

/**
 * The files that the React plugin leaves alone: the packages, as its default does, and the sources
 * of `@chess/rules`, which the workspace links outside `node_modules`. They hold no JSX and no
 * component; compiled by the plugin, they would reach the coverage of the tests of this app with
 * other branches than in the project of the rules, and lower the coverage of the package.
 */
const NON_REACT_FILES = Object.freeze([/\/node_modules\//, /\/packages\/rules\//]);

/**
 * The files of a build that the service worker keeps for offline play: the app shell (the page,
 * its script and its stylesheet), the fonts under `/assets/`, and the engine of `/engine/`, its
 * script, its WebAssembly and its license, `COPYING`, which has no extension.
 */
const PRECACHED_FILES = Object.freeze(['**/*.{html,js,css,woff2,wasm}', 'engine/COPYING']);

/**
 * The options of the service worker of the app, which `vite-plugin-pwa` writes into the build with
 * Workbox (docs/architecture.md, The web app). It precaches `PRECACHED_FILES` and answers every
 * navigation with the page, so that the app loads without the network. A new deployment brings a
 * new worker, which takes over at once (`skipWaiting`, `clientsClaim`) without reloading the open
 * pages: a game in progress goes on with the code it loaded, and the next load of the page runs the
 * new version. `src/service-worker/` registers it, so the plugin injects nothing in the page, and
 * the app has no web app manifest. Not frozen: the plugin completes the options it receives.
 */
const SERVICE_WORKER_PLUGIN_OPTIONS = {
  strategies: 'generateSW',
  filename: SERVICE_WORKER_FILE,
  injectRegister: false,
  manifest: false,
  workbox: {
    globPatterns: [...PRECACHED_FILES],
    navigateFallback: 'index.html',
    cleanupOutdatedCaches: true,
    skipWaiting: true,
    clientsClaim: true,
    // One file for the worker, without a Workbox script beside it to precache or to keep.
    inlineWorkboxRuntime: true,
  },
};

/**
 * Vite config of the React app: the dev server, the build into `dist/` and its preview. The React
 * plugin compiles the JSX and, in the dev server only, adds Fast Refresh; the engine plugin puts
 * the files of Stockfish in `public/engine/`, which the site serves at `/engine/`; the PWA plugin
 * writes the service worker of the build; and the preview sends the headers of `_headers`, as the
 * Worker does.
 */
export default defineConfig({
  plugins: [
    react({ exclude: [...NON_REACT_FILES] }),
    engineFiles(),
    VitePWA(SERVICE_WORKER_PLUGIN_OPTIONS),
    previewHeaders(),
  ],
});
