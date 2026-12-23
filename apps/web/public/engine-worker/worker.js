/**
 * The script of the worker of the engine: it runs Stockfish, the file of the `stockfish` package as
 * it is, once `load.js` has taken over the request of its WebAssembly.
 *
 * The app talks to Stockfish as if this file were not there, with the same UCI messages. Both
 * imports are static: the worker reports an `error` when one cannot load, and Stockfish listens
 * before the first message arrives.
 */
import './load.js';
import '../engine/stockfish-19-lite-single.js';
