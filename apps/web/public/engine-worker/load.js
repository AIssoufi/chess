/** The WebAssembly of the engine. Stockfish would look for it beside the script of the worker. */
const ENGINE_WASM_URL = '/engine/stockfish-19-lite-single.wasm';

const nativeFetch = self.fetch.bind(self);

/**
 * Loads the WebAssembly of the engine, the only file that Stockfish asks for, whatever the address
 * it gives.
 *
 * Stockfish leaves the promise of that load without a handler: when the player leaves the page
 * while the file loads, the request is cut and WebKit reports the rejection as an error of the page
 * (#538). So a load that fails is logged here, and Stockfish keeps waiting for it. The file is read
 * whole before Stockfish gets it, since the request may also be cut in the middle of the body. An
 * answer of the server, even an error, goes to Stockfish as it is.
 *
 * @param {RequestInfo | URL} _url The address that Stockfish found.
 * @param {RequestInit} [options]
 * @returns {Promise<Response>} The answer, or a promise that stays pending when the load fails.
 */
self.fetch = async (_url, options) => {
  try {
    const response = await nativeFetch(ENGINE_WASM_URL, options);
    return new Response(await response.arrayBuffer(), response);
  } catch (error) {
    console.warn('The engine did not load:', error);
    return new Promise(() => {});
  }
};
