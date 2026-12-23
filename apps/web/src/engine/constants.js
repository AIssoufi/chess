/**
 * The folder of the site that serves the engine: `public/engine/` in the sources of the app, where
 * the build copies the files of the `stockfish` package (ADR 0017).
 */
export const ENGINE_FOLDER = 'engine';

/**
 * The files of the engine, by role: the single-threaded lite build of Stockfish, which needs no
 * cross-origin isolation, its WebAssembly, which `public/engine-worker/load.js` loads for the
 * script, and its license, the GPL-3.0, served with it.
 */
export const ENGINE_FILES = Object.freeze({
  script: 'stockfish-19-lite-single.js',
  wasm: 'stockfish-19-lite-single.wasm',
  license: 'COPYING',
});

/**
 * The script that the Web Worker of the engine runs, of `public/engine-worker/`: it runs Stockfish,
 * and handles a load of its WebAssembly that the player cuts by leaving the page (#538).
 */
export const ENGINE_WORKER_URL = '/engine-worker/worker.js';

/** The options of that worker, a module: it imports Stockfish. */
export const ENGINE_WORKER_OPTIONS = Object.freeze({ type: 'module' });

/** The commands of the Universal Chess Interface that the engine receives. */
export const UCI_COMMANDS = Object.freeze({
  uci: 'uci',
  newGame: 'ucinewgame',
  isReady: 'isready',
  stop: 'stop',
});

/**
 * The names of the UCI options of Stockfish that set the strength of a level. Under `Skill Level`,
 * Stockfish weighs its best `MultiPV` moves, at least 4, and picks one at random, the more so the
 * lower the skill: a larger `MultiPV` lets it pick worse moves.
 */
export const UCI_OPTIONS = Object.freeze({
  skillLevel: 'Skill Level',
  multiPv: 'MultiPV',
  limitStrength: 'UCI_LimitStrength',
  elo: 'UCI_Elo',
});

/** The most moves that `MultiPV` weighs, Stockfish's maximum: more than any position has. */
export const ALL_MOVES_MULTI_PV = 256;

/** The line that ends each search of the engine, its move in the first group: `bestmove e2e4`. */
export const BEST_MOVE_PATTERN = /^bestmove\s+(\S+)/;

/** What the engine gives as its move in a position that has none, after a mate or a stalemate. */
export const NO_MOVE = '(none)';

/** The message of the error of a search when the worker of the engine fails, to load or to run. */
export const ENGINE_FAILURE_MESSAGE = 'The engine worker failed';
