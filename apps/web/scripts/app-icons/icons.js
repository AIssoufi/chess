import { copyFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';
import { TEST_MODE } from '../engine/constants.js';
import {
  APP_ICONS,
  APP_ICONS_PLUGIN_NAME,
  APP_PUBLIC_DIR,
  DESIGN_ASSETS_DIR,
} from './constants.js';

/**
 * @typedef {object} WriteAppIconsParams
 * @property {string} [sourceDir] The folder of the logo files, that of the design system by
 *   default.
 * @property {string} [targetDir] The folder to write the icons to, created when missing.
 */

/**
 * Writes the icons of the app from the logo files of the design system, in place of those already
 * there: a copy of each SVG icon, and each PNG icon drawn from its SVG at its size.
 *
 * @param {WriteAppIconsParams} [params]
 * @returns {Promise<string[]>} The paths of the icons, in the order of `APP_ICONS`.
 */
export async function writeAppIcons({
  sourceDir = DESIGN_ASSETS_DIR,
  targetDir = APP_PUBLIC_DIR,
} = {}) {
  await mkdir(targetDir, { recursive: true });
  return Promise.all(
    APP_ICONS.map(async ({ file, source, size }) => {
      const sourcePath = join(sourceDir, source);
      const target = join(targetDir, file);
      const isVector = size === null;
      if (isVector) await copyFile(sourcePath, target);
      else await sharp(sourcePath).resize(size, size).png().toFile(target);
      return target;
    })
  );
}

/**
 * The Vite plugin that writes the icons of the app to `public/` when the dev server or a build
 * starts, so that Vite serves them at the root of the site and copies them to the build: the
 * favicons, the iOS touch icon and the icons of the web app manifest, drawn from the logo files of
 * `src/design-system/assets/` (deviation #374). The icons are not tracked by git. Under Vitest,
 * which serves no page, it writes nothing.
 *
 * @returns {import('vite').Plugin} The plugin.
 */
export function appIcons() {
  return {
    name: APP_ICONS_PLUGIN_NAME,
    apply: (_config, { mode }) => mode !== TEST_MODE,
    async buildStart() {
      await writeAppIcons();
    },
  };
}
