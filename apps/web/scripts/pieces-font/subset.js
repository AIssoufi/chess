import { execFile } from 'node:child_process';
import { copyFile, mkdir, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import {
  COMMAND_NOT_FOUND_CODE,
  FONTS_FOLDER,
  PIECES_UNICODE_RANGE,
  SOURCE_FONT_FILE,
  SOURCE_LICENSE_FILE,
  SUBSET_FONT_FILE,
  SUBSET_LICENSE_FILE,
  SUBSETTER_COMMAND,
  SUBSETTER_INSTALL_HINT,
} from './constants.js';

// Writes the font of the chess pieces again from the @fontsource/noto-sans-symbols-2 package, after
// a change of its version: `pnpm --filter @chess/web pieces-font`, then commit the subset. It keeps
// the twelve pieces of the symbols file of the package and copies its license next to them. The
// build bundles the committed subset, so neither the build nor the CI needs fontTools.
const runFile = promisify(execFile);

try {
  await mkdir(FONTS_FOLDER, { recursive: true });
  await runFile(SUBSETTER_COMMAND, [
    fileURLToPath(SOURCE_FONT_FILE),
    `--unicodes=${PIECES_UNICODE_RANGE}`,
    '--flavor=woff2',
    `--output-file=${fileURLToPath(SUBSET_FONT_FILE)}`,
  ]);
  await copyFile(SOURCE_LICENSE_FILE, SUBSET_LICENSE_FILE);
} catch (error) {
  const isSubsetterMissing =
    error.code === COMMAND_NOT_FOUND_CODE && error.path === SUBSETTER_COMMAND;
  if (isSubsetterMissing) {
    console.error(`${SUBSETTER_COMMAND} is missing: ${SUBSETTER_INSTALL_HINT}`);
    process.exit(1);
  }
  throw error;
}

const { size } = await stat(SUBSET_FONT_FILE);
console.log(`${fileURLToPath(SUBSET_FONT_FILE)}: ${size} bytes`);
