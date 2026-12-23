import { expect } from '@playwright/test';
import { ENGINE_FILES, ENGINE_SCRIPT_URL } from '../../../apps/web/src/engine/constants.js';
import { ENGINE_LOAD_TIMEOUT_MS } from './constants.js';

/**
 * Tells whether a worker of the page is the one that runs the engine of the computer. Firefox gives
 * the address of a worker as the page wrote it, a path here, the other browsers in full.
 *
 * @param {import('@playwright/test').Worker} worker A worker of the page.
 * @returns {boolean} `true` for the worker of Stockfish.
 */
function isEngineWorker(worker) {
  return worker.url().endsWith(ENGINE_SCRIPT_URL);
}

/**
 * Waits until the engine of the game against the computer is loaded: its worker has received the
 * whole WebAssembly file, which the browser then lists among the resources of the worker. A test
 * that leaves or reloads the page of that game waits for it first, while the engine does not think,
 * since a search keeps the worker busy. WebKit reports the load that the departure cuts as an error
 * of the page, « Load failed », which comes from the script of Stockfish and changes nothing for
 * the player (#538, ADR 0017).
 *
 * @param {import('@playwright/test').Page} page The page of the game against the computer.
 * @returns {Promise<void>} Resolves once the engine is loaded.
 */
export async function waitForEngine(page) {
  const worker =
    page.workers().findLast(isEngineWorker) ??
    (await page.waitForEvent('worker', {
      predicate: isEngineWorker,
      timeout: ENGINE_LOAD_TIMEOUT_MS,
    }));
  const isWasmLoaded = () =>
    worker.evaluate(
      (fileName) =>
        performance
          .getEntriesByType('resource')
          .some(({ name, responseEnd }) => name.endsWith(fileName) && responseEnd > 0),
      ENGINE_FILES.wasm
    );
  await expect
    .poll(isWasmLoaded, { message: 'the engine is loaded', timeout: ENGINE_LOAD_TIMEOUT_MS })
    .toBe(true);
}
