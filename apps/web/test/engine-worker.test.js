// @vitest-environment node
import { readFile } from 'node:fs/promises';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ENGINE_FILES, ENGINE_FOLDER, ENGINE_WORKER_URL } from '../src/engine/constants.js';

/** The address of the WebAssembly of the engine on the site. */
const ENGINE_WASM_PATH = `/${ENGINE_FOLDER}/${ENGINE_FILES.wasm}`;

/** The address that Stockfish finds for its WebAssembly: beside the script of the worker. */
const GUESSED_WASM_URL = 'https://chess.example/engine-worker/worker.wasm';

/** How long a promise that must stay pending gets to settle, in milliseconds. */
const SETTLE_DELAY_MS = 20;

/** What a test reads of a promise that is still pending. */
const PENDING = 'pending';

/**
 * @param {Promise<unknown>} promise
 * @returns {Promise<unknown>} Its value, or `PENDING` when it has none after a while.
 */
function readSoon(promise) {
  return Promise.race([
    promise,
    new Promise((resolve) => {
      setTimeout(resolve, SETTLE_DELAY_MS, PENDING);
    }),
  ]);
}

describe('the worker of the engine', () => {
  it('takes over the load, then runs Stockfish, with static imports only', async () => {
    const script = await readFile(
      new URL(`../public${ENGINE_WORKER_URL}`, import.meta.url),
      'utf8'
    );

    const code = script.replace(/\/\*[\s\S]*?\*\//g, '').trim();
    expect(code.split('\n')).toEqual([
      "import './load.js';",
      `import '../${ENGINE_FOLDER}/${ENGINE_FILES.script}';`,
    ]);
  });
});

describe('the load of the WebAssembly', () => {
  /** The `fetch` of the browser, which each test makes answer or fail. */
  let nativeFetch;
  /** The global of the worker, whose `fetch` the module replaces. */
  let worker;

  beforeEach(async () => {
    nativeFetch = vi.fn();
    worker = { fetch: nativeFetch };
    vi.stubGlobal('self', worker);
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.resetModules();
    await import('../public/engine-worker/load.js');
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('asks for the file of the site, whatever the address that Stockfish found', async () => {
    const options = { credentials: 'same-origin' };
    nativeFetch.mockResolvedValue(new Response('wasm'));

    await worker.fetch(GUESSED_WASM_URL, options);

    expect(nativeFetch.mock.calls).toEqual([[ENGINE_WASM_PATH, options]]);
  });

  it('gives the file to Stockfish, with the type that lets it compile while it streams', async () => {
    const bytes = Uint8Array.of(0x00, 0x61, 0x73, 0x6d);
    const headers = { 'content-type': 'application/wasm' };
    nativeFetch.mockResolvedValue(new Response(bytes, { headers }));

    const response = await worker.fetch(GUESSED_WASM_URL);

    expect(response.ok).toBe(true);
    expect(response.headers.get('content-type')).toBe('application/wasm');
    expect(new Uint8Array(await response.arrayBuffer())).toEqual(bytes);
    expect(console.warn).not.toHaveBeenCalled();
  });

  it.each([
    [404, 'Not Found'],
    [500, 'Internal Server Error'],
  ])('leaves an answer %i to Stockfish, which refuses it', async (status, statusText) => {
    nativeFetch.mockResolvedValue(new Response(statusText, { status, statusText }));

    const response = await worker.fetch(GUESSED_WASM_URL);

    expect(response).toMatchObject({ ok: false, status, statusText });
    expect(console.warn).not.toHaveBeenCalled();
  });

  it('logs a request cut before its answer, and rejects nothing', async () => {
    const error = new TypeError('Load failed');
    nativeFetch.mockRejectedValue(error);

    expect(await readSoon(worker.fetch(GUESSED_WASM_URL))).toBe(PENDING);
    expect(console.warn.mock.calls).toEqual([['The engine did not load:', error]]);
  });

  it('logs a request cut in the middle of the file, and rejects nothing', async () => {
    const error = new TypeError('Load failed');
    const body = new ReadableStream({
      start(controller) {
        controller.enqueue(Uint8Array.of(0x00));
      },
      pull(controller) {
        controller.error(error);
      },
    });
    nativeFetch.mockResolvedValue(new Response(body));

    expect(await readSoon(worker.fetch(GUESSED_WASM_URL))).toBe(PENDING);
    expect(console.warn.mock.calls).toEqual([['The engine did not load:', error]]);
  });
});
