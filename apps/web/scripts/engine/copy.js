import { copyFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import {
  ENGINE_FILE_COPIES,
  ENGINE_PACKAGE_DIR,
  ENGINE_PLUGIN_NAME,
  ENGINE_PUBLIC_DIR,
  TEST_MODE,
} from './constants.js';

/**
 * @typedef {object} CopyEngineFilesParams
 * @property {string} [packageDir] The folder of the `stockfish` package.
 * @property {string} [targetDir] The folder to copy the engine to, created when missing.
 */

/**
 * Copies the script, the WebAssembly and the license of the engine from the `stockfish` package to
 * a folder, in place of the copies already there.
 *
 * @param {CopyEngineFilesParams} [params]
 * @returns {Promise<string[]>} The paths of the copies, in the order of `ENGINE_FILE_COPIES`.
 */
export async function copyEngineFiles({
  packageDir = ENGINE_PACKAGE_DIR,
  targetDir = ENGINE_PUBLIC_DIR,
} = {}) {
  await mkdir(targetDir, { recursive: true });
  return Promise.all(
    ENGINE_FILE_COPIES.map(async ({ from, to }) => {
      const target = join(targetDir, to);
      await copyFile(join(packageDir, from), target);
      return target;
    })
  );
}

/**
 * The Vite plugin that puts the engine in `public/engine/` when the dev server or a build starts,
 * so that Vite serves it at `/engine/` and copies it to the build, from the version of the
 * `stockfish` package that the lockfile pins (ADR 0017). The copies are not tracked by git. Under
 * Vitest, which serves no page, it copies nothing.
 *
 * @returns {import('vite').Plugin} The plugin.
 */
export function engineFiles() {
  return {
    name: ENGINE_PLUGIN_NAME,
    apply: (_config, { mode }) => mode !== TEST_MODE,
    async buildStart() {
      await copyEngineFiles();
    },
  };
}
