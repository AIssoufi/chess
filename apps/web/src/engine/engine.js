import {
  ENGINE_FAILURE_MESSAGE,
  ENGINE_WORKER_OPTIONS,
  ENGINE_WORKER_URL,
  UCI_COMMANDS,
} from './constants.js';
import {
  buildGoCommand,
  buildOptionCommands,
  buildPositionCommand,
  getEngineLevel,
  readBestMove,
} from './utils.js';

/**
 * The part of a `Worker` that the engine uses, which the tests fake.
 *
 * @typedef {object} EngineWorker
 * @property {(command: string) => void} postMessage Sends a UCI command to the engine.
 * @property {(type: string, listener: (event: { data?: unknown }) => void) => void}
 *   addEventListener Listens to the output of the engine (`message`) and to its failure (`error`).
 * @property {() => void} terminate Stops the worker at once, with its search.
 */

/**
 * @typedef {object} Engine
 * @property {(moves: readonly string[]) => Promise<string | null>} findMove Asks for the move of
 *   the side to play after moves in UCI from the starting position. Resolves with the move in UCI
 *   once the engine has answered and the think time of its level has passed, with `null` in a
 *   position without a move or when the search is cancelled or the engine terminated, and rejects
 *   when the worker fails.
 * @property {() => void} cancel Gives up the searches under way, whose promises resolve with
 *   `null` at once, and stops the engine thinking over them.
 * @property {() => void} terminate Stops the worker for good, with its search; the searches under
 *   way and those asked for afterwards resolve with `null`.
 */

/**
 * @typedef {object} CreateEngineParams
 * @property {number} level The level of the computer, from 1 to 8, which sets the strength of the
 *   engine and its think time.
 * @property {() => EngineWorker} [createWorker] Starts the worker that runs the engine: Stockfish
 *   from the files of the site by default.
 */

/**
 * @typedef {object} Search
 * @property {(uci: string | null) => void} resolve Resolves the promise of the search.
 * @property {(error: Error) => void} reject Rejects it.
 * @property {boolean} hasAnswer Whether the engine has given its move.
 * @property {string | null} uci That move.
 * @property {boolean} isTimeUp Whether the think time of the level has passed.
 * @property {ReturnType<typeof setTimeout> | undefined} timer The timer of the think time.
 */

/**
 * Starts Stockfish in a Web Worker, from the files of the site.
 *
 * @returns {Worker} The worker.
 */
function startStockfishWorker() {
  return new Worker(ENGINE_WORKER_URL, ENGINE_WORKER_OPTIONS);
}

/**
 * Gives an engine whose worker could not start: each search fails, as after an error of the worker.
 *
 * @returns {Engine} The engine, whose `cancel` and `terminate` do nothing.
 */
function createFailedEngine() {
  return {
    findMove: () => Promise.reject(new Error(ENGINE_FAILURE_MESSAGE)),
    cancel: () => {},
    terminate: () => {},
  };
}

/**
 * Starts the engine of the computer in a Web Worker, at the strength of a level, and speaks UCI
 * with it (ADR 0017). Each search hands it the moves played from the starting position and reads
 * its `bestmove`; the searches answer in the order they were asked, so a search given up still
 * takes its `bestmove`, which is then dropped. The engine never blocks the page: it runs in its
 * worker, and `terminate` stops it at once.
 *
 * @param {CreateEngineParams} params
 * @returns {Engine} The engine.
 * @throws {RangeError} For a level that is not one of the computer. A worker that cannot start
 *   throws nothing: the searches of the engine fail instead.
 * @example
 * const engine = createEngine({ level: 4 });
 * await engine.findMove(['e2e4']); // 'e7e5', or another reply of black
 * engine.terminate();
 */
export function createEngine({ level, createWorker = startStockfishWorker }) {
  const settings = getEngineLevel(level);
  if (settings === null) throw new RangeError(`Not a level of the computer: ${level}`);

  let worker;
  try {
    worker = createWorker();
  } catch {
    // A browser without Web Workers, or one that refuses the script, gets an engine that fails.
    return createFailedEngine();
  }
  /** @type {Search[]} The searches whose `bestmove` has not come yet, in the order of their `go`. */
  const awaitingAnswer = [];
  /** @type {Set<Search>} The searches whose promise has not settled yet. */
  const unsettled = new Set();
  /** @type {Error | null} */
  let failure = null;
  let isTerminated = false;

  /** @param {string} command */
  const send = (command) => worker.postMessage(command);

  /**
   * @param {Search} search
   * @param {() => void} settleSearch Resolves or rejects its promise.
   */
  const settle = (search, settleSearch) => {
    if (!unsettled.delete(search)) return;
    clearTimeout(search.timer);
    settleSearch();
  };

  /** @param {Search} search */
  const resolveWhenDone = (search) => {
    const isDone = search.hasAnswer && search.isTimeUp;
    if (isDone) settle(search, () => search.resolve(search.uci));
  };

  /** @param {(search: Search) => void} settleSearch */
  const settleAll = (settleSearch) => {
    for (const search of [...unsettled]) settle(search, () => settleSearch(search));
  };

  worker.addEventListener('message', ({ data }) => {
    const bestMove = readBestMove(data);
    if (bestMove === null) return;
    const search = awaitingAnswer.shift();
    if (search === undefined) return;
    search.hasAnswer = true;
    search.uci = bestMove.uci;
    resolveWhenDone(search);
  });

  worker.addEventListener('error', () => {
    failure = new Error(ENGINE_FAILURE_MESSAGE);
    awaitingAnswer.length = 0;
    settleAll((search) => search.reject(failure));
  });

  const setupCommands = [
    UCI_COMMANDS.uci,
    ...buildOptionCommands(settings.options),
    UCI_COMMANDS.newGame,
    UCI_COMMANDS.isReady,
  ];
  setupCommands.forEach(send);

  return {
    findMove(moves) {
      if (isTerminated) return Promise.resolve(null);
      if (failure !== null) return Promise.reject(failure);
      return new Promise((resolve, reject) => {
        /** @type {Search} */
        const search = {
          resolve,
          reject,
          hasAnswer: false,
          uci: null,
          isTimeUp: false,
          timer: undefined,
        };
        search.timer = setTimeout(() => {
          search.isTimeUp = true;
          resolveWhenDone(search);
        }, settings.thinkTimeMs);
        unsettled.add(search);
        awaitingAnswer.push(search);
        send(buildPositionCommand(moves));
        send(buildGoCommand(settings));
      });
    },
    cancel() {
      const isThinking = [...unsettled].some((search) => !search.hasAnswer);
      settleAll((search) => search.resolve(null));
      if (isThinking) send(UCI_COMMANDS.stop);
    },
    terminate() {
      if (isTerminated) return;
      isTerminated = true;
      worker.terminate();
      awaitingAnswer.length = 0;
      settleAll((search) => search.resolve(null));
    },
  };
}
