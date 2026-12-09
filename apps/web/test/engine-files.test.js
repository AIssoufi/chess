// @vitest-environment node
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  ENGINE_FILE_COPIES,
  ENGINE_PACKAGE_DIR,
  ENGINE_PLUGIN_NAME,
} from '../scripts/engine/constants.js';
import { copyEngineFiles, engineFiles } from '../scripts/engine/copy.js';
import { ENGINE_FILES } from '../src/engine/constants.js';

/** The first bytes of every WebAssembly module: `\0asm`. */
const WASM_MAGIC = Object.freeze([0x00, 0x61, 0x73, 0x6d]);

describe('copyEngineFiles', () => {
  let targetDir;

  beforeEach(async () => {
    targetDir = join(await mkdtemp(join(tmpdir(), 'chess-engine-')), 'engine');
  });

  afterEach(async () => {
    await rm(join(targetDir, '..'), { recursive: true, force: true });
  });

  it('copies the script, the WebAssembly and the license, creating the folder', async () => {
    const copies = await copyEngineFiles({ targetDir });

    expect((await readdir(targetDir)).sort()).toEqual(
      [ENGINE_FILES.license, ENGINE_FILES.script, ENGINE_FILES.wasm].sort()
    );
    expect(copies).toEqual(ENGINE_FILE_COPIES.map(({ to }) => join(targetDir, to)));
  });

  it.each(ENGINE_FILE_COPIES)('copies $from as $to, byte for byte', async ({ from, to }) => {
    await copyEngineFiles({ targetDir });

    const copy = await readFile(join(targetDir, to));
    expect(copy.equals(await readFile(join(ENGINE_PACKAGE_DIR, from)))).toBe(true);
  });

  it('copies a real WebAssembly module and the GPL-3.0', async () => {
    await copyEngineFiles({ targetDir });

    const wasm = await readFile(join(targetDir, ENGINE_FILES.wasm));
    expect([...wasm.subarray(0, WASM_MAGIC.length)]).toEqual(WASM_MAGIC);
    const license = await readFile(join(targetDir, ENGINE_FILES.license), 'utf8');
    expect(license).toContain('GNU GENERAL PUBLIC LICENSE');
    expect(license).toContain('Version 3');
  });

  it('replaces a stale copy', async () => {
    await copyEngineFiles({ targetDir });
    await writeFile(join(targetDir, ENGINE_FILES.script), 'stale');

    await copyEngineFiles({ targetDir });

    const script = await readFile(join(targetDir, ENGINE_FILES.script), 'utf8');
    expect(script).not.toBe('stale');
  });

  it('fails when the package lacks a file', async () => {
    const emptyPackageDir = join(targetDir, '..');

    await expect(copyEngineFiles({ packageDir: emptyPackageDir, targetDir })).rejects.toThrow(
      /ENOENT/
    );
  });
});

describe('engineFiles', () => {
  it('names itself after the engine', () => {
    expect(engineFiles().name).toBe(ENGINE_PLUGIN_NAME);
  });

  it.each([
    ['the build', { command: 'build', mode: 'production' }],
    ['the dev server', { command: 'serve', mode: 'development' }],
  ])('copies the engine for %s', (_case, env) => {
    expect(engineFiles().apply({}, env)).toBe(true);
  });

  it('copies nothing under Vitest', () => {
    expect(engineFiles().apply({}, { command: 'serve', mode: 'test' })).toBe(false);
  });
});
