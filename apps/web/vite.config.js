import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { MANIFEST_ICONS } from './scripts/app-icons/constants.js';
import { appIcons } from './scripts/app-icons/icons.js';
import { engineFiles } from './scripts/engine/copy.js';
import { previewHeaders } from './scripts/preview-headers/plugin.js';
import { THEME_COLORS, THEMES } from './src/design-system/theme/constants.js';
import { NETWORK_ONLY_NAVIGATIONS, SERVICE_WORKER_FILE } from './src/service-worker/constants.js';

/**
 * The files that the React plugin leaves alone: the packages, as its default does, and the sources
 * of `@chess/rules`, which the workspace links outside `node_modules`. They hold no JSX and no
 * component; compiled by the plugin, they would reach the coverage of the tests of this app with
 * other branches than in the project of the rules, and lower the coverage of the package.
 */
const NON_REACT_FILES = Object.freeze([/\/node_modules\//, /\/packages\/rules\//]);

/**
 * The files of a build that the service worker keeps for offline play: the app shell (the page,
 * its script and its stylesheet), the fonts under `/assets/`, the icons at the root of the site,
 * the script of the worker of the engine, in `/engine-worker/`, and the engine of `/engine/`, its
 * script, its WebAssembly and its license, `COPYING`, which has no extension. `vite-plugin-pwa` adds
 * the web app manifest itself.
 */
const PRECACHED_FILES = Object.freeze(['**/*.{html,js,css,woff2,wasm,png,svg}', 'engine/COPYING']);

/**
 * The web app manifest, which lets a browser install the app (docs/design/system/README.md, Logo
 * and favicon): its name, the word « Jeu d'échecs » that the title of the home page and the uptime
 * monitor share, the colors of the `ground` token of the dark theme, the default one, and the
 * icons drawn from `app-icon.svg`. A manifest has a single color for each member: the page then
 * sets its `theme-color` to the theme shown. Not frozen: the plugin completes the manifest.
 */
const WEB_APP_MANIFEST = {
  name: "Jeu d'échecs",
  short_name: 'Échecs',
  // Left out, rather than the English description of package.json that the plugin would take.
  description: undefined,
  lang: 'fr',
  // The identity of the installed app, the default one, kept if `start_url` ever changes.
  id: '/',
  start_url: '/',
  scope: '/',
  display: 'standalone',
  theme_color: THEME_COLORS[THEMES.dark],
  background_color: THEME_COLORS[THEMES.dark],
  icons: MANIFEST_ICONS.map((icon) => ({ ...icon })),
};

/**
 * The options of `vite-plugin-pwa`, which writes into the build the web app manifest, linked from
 * the page, and the service worker of the app, with Workbox (docs/architecture/web-app.md).
 * The worker precaches `PRECACHED_FILES` and the manifest, and answers every navigation with the
 * page, so that the app loads without the network, but those of `NETWORK_ONLY_NAVIGATIONS`, the
 * API, which reach the Worker (deviation #459). A new deployment brings a new worker, which
 * takes over at once (`skipWaiting`, `clientsClaim`) without reloading the open pages: a game in
 * progress goes on with the code it loaded, and the next load of the page runs the new version.
 * `src/service-worker/` registers it, so the plugin injects no script in the page. The icons of the
 * manifest are files of the build that `PRECACHED_FILES` lists, so the plugin does not add them a
 * second time. Not frozen: the plugin completes the options it receives.
 */
const SERVICE_WORKER_PLUGIN_OPTIONS = {
  strategies: 'generateSW',
  filename: SERVICE_WORKER_FILE,
  injectRegister: false,
  manifest: WEB_APP_MANIFEST,
  includeManifestIcons: false,
  workbox: {
    globPatterns: [...PRECACHED_FILES],
    navigateFallback: 'index.html',
    navigateFallbackDenylist: [...NETWORK_ONLY_NAVIGATIONS],
    cleanupOutdatedCaches: true,
    skipWaiting: true,
    clientsClaim: true,
    // One file for the worker, without a Workbox script beside it to precache or to keep.
    inlineWorkboxRuntime: true,
  },
};

/**
 * The plugins of the app, which its own config and that of the Worker share: the Worker builds the
 * app as its static assets (`apps/server/vite.config.js`). The React plugin compiles the JSX and,
 * in a dev server only, adds Fast Refresh; the engine plugin puts the files of Stockfish in
 * `public/engine/`, which the site serves at `/engine/`; the icons plugin draws the icons of the
 * app in `public/`; and the PWA plugin writes the web app manifest and the service worker of the
 * build. Each call makes new plugins, the PWA one with its own copy of the options it completes.
 *
 * @returns {import('vite').PluginOption[]} The plugins, in the order they run.
 */
export function createAppPlugins() {
  return [
    react({ exclude: [...NON_REACT_FILES] }),
    engineFiles(),
    appIcons(),
    VitePWA(structuredClone(SERVICE_WORKER_PLUGIN_OPTIONS)),
  ];
}

/**
 * Vite config of the React app: its dev server, its build into `dist/` and the preview of that
 * build, with the plugins of `createAppPlugins`, and the one that makes the preview send the
 * headers of `_headers`, as the Worker does.
 */
export default defineConfig({
  plugins: [...createAppPlugins(), previewHeaders()],
});
