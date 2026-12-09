import { fileURLToPath } from 'node:url';
import { ENGINE_FILES, ENGINE_FOLDER } from '../../src/engine/constants.js';

/** The folder of the `stockfish` package, whose files the site serves as they are. */
export const ENGINE_PACKAGE_DIR = fileURLToPath(
  new URL('.', import.meta.resolve('stockfish/package.json'))
);

/** The folder of the app where the engine goes, which Vite serves in dev and copies to the build. */
export const ENGINE_PUBLIC_DIR = fileURLToPath(
  new URL(`../../public/${ENGINE_FOLDER}/`, import.meta.url)
);

/**
 * Each file of the engine: its path in the package, and its name in the site. The license of the
 * package, `Copying.txt`, is served as `COPYING`, the name that the GPL gives it.
 */
export const ENGINE_FILE_COPIES = Object.freeze([
  Object.freeze({ from: `bin/${ENGINE_FILES.script}`, to: ENGINE_FILES.script }),
  Object.freeze({ from: `bin/${ENGINE_FILES.wasm}`, to: ENGINE_FILES.wasm }),
  Object.freeze({ from: 'Copying.txt', to: ENGINE_FILES.license }),
]);

/** The name of the Vite plugin that copies the engine, as Vite reports it. */
export const ENGINE_PLUGIN_NAME = 'chess:engine-files';

/** The mode of Vite under Vitest, whose tests serve no page and need no engine. */
export const TEST_MODE = 'test';
