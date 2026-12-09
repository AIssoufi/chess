import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { engineFiles } from './scripts/engine/copy.js';

/**
 * The files that the React plugin leaves alone: the packages, as its default does, and the sources
 * of `@chess/rules`, which the workspace links outside `node_modules`. They hold no JSX and no
 * component; compiled by the plugin, they would reach the coverage of the tests of this app with
 * other branches than in the project of the rules, and lower the coverage of the package.
 */
const NON_REACT_FILES = Object.freeze([/\/node_modules\//, /\/packages\/rules\//]);

/**
 * Vite config of the React app: the dev server, the build into `dist/` and its preview. The React
 * plugin compiles the JSX and, in the dev server only, adds Fast Refresh; the engine plugin puts
 * the files of Stockfish in `public/engine/`, which the site serves at `/engine/`.
 */
export default defineConfig({
  plugins: [react({ exclude: [...NON_REACT_FILES] }), engineFiles()],
});
