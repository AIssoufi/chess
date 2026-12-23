import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ENGINE_FAILURE_MESSAGE, ENGINE_WORKER_OPTIONS, ENGINE_WORKER_URL } from './constants.js';
import { createEngine } from './engine.js';

/** The think time of level 1, in milliseconds. */
const LEVEL_1_THINK_TIME_MS = 300;

/**
 * A worker that records the commands it receives, and sends the messages and the errors that a
 * test asks for, as the worker of Stockfish would.
 */
class FakeWorker {
  /** @param {string} [url] The script of the worker. */
  constructor(url) {
    this.url = url;
    this.commands = [];
    this.listeners = { message: [], error: [] };
    this.isTerminated = false;
  }

  /** @param {string} command */
  postMessage(command) {
    this.commands.push(command);
  }

  /**
   * @param {string} type
   * @param {(event: object) => void} listener
   */
  addEventListener(type, listener) {
    this.listeners[type].push(listener);
  }

  terminate() {
    this.isTerminated = true;
  }

  /** @param {unknown} data A message of the engine. */
  emit(data) {
    for (const listener of this.listeners.message) listener({ data });
  }

  fail() {
    for (const listener of this.listeners.error) listener({ message: 'Failed to load' });
  }
}

/**
 * Follows a promise, to tell whether it has settled and with what.
 *
 * @param {Promise<unknown>} promise
 * @returns {{ isSettled: boolean, value?: unknown, error?: unknown }} What it settled with, kept up
 *   to date.
 */
function track(promise) {
  const state = { isSettled: false };
  promise.then(
    (value) => Object.assign(state, { isSettled: true, value }),
    (error) => Object.assign(state, { isSettled: true, error })
  );
  return state;
}

/**
 * Starts an engine on a fake worker.
 *
 * @param {number} [level] The level of the computer.
 * @returns {{ engine: import('./engine.js').Engine, worker: FakeWorker }} The engine and its
 *   worker.
 */
function startEngine(level = 1) {
  const worker = new FakeWorker();
  const engine = createEngine({ level, createWorker: () => worker });
  worker.commands.length = 0;
  return { engine, worker };
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('createEngine', () => {
  it('sets up the engine at the strength of level 1, choosing among all its moves', () => {
    const worker = new FakeWorker();
    createEngine({ level: 1, createWorker: () => worker });

    expect(worker.commands).toEqual([
      'uci',
      'setoption name Skill Level value 0',
      'setoption name MultiPV value 256',
      'ucinewgame',
      'isready',
    ]);
  });

  it('sets up the engine at the strength of level 4, with the choice of Stockfish', () => {
    const worker = new FakeWorker();
    createEngine({ level: 4, createWorker: () => worker });

    expect(worker.commands).toEqual([
      'uci',
      'setoption name Skill Level value 1',
      'ucinewgame',
      'isready',
    ]);
  });

  it('sets up the engine at the Elo of level 8', () => {
    const worker = new FakeWorker();
    createEngine({ level: 8, createWorker: () => worker });

    expect(worker.commands).toEqual([
      'uci',
      'setoption name UCI_LimitStrength value true',
      'setoption name UCI_Elo value 2500',
      'ucinewgame',
      'isready',
    ]);
  });

  it('runs Stockfish from the files of the site by default', () => {
    const starts = [];
    vi.stubGlobal(
      'Worker',
      class extends FakeWorker {
        constructor(...args) {
          super(...args);
          starts.push(args);
        }
      }
    );

    createEngine({ level: 4 }).terminate();

    expect(starts).toEqual([[ENGINE_WORKER_URL, ENGINE_WORKER_OPTIONS]]);
  });

  it.each([
    ['zero', 0],
    ['the level after the last one', 9],
    ['a fractional level', 1.5],
    ['a level as a string', '4'],
    ['undefined', undefined],
  ])('refuses %s, and starts no worker', (_case, level) => {
    const createWorker = vi.fn(() => new FakeWorker());

    expect(() => createEngine({ level, createWorker })).toThrow(RangeError);
    expect(createWorker).not.toHaveBeenCalled();
  });
});

describe('findMove', () => {
  it('hands the engine the game, and searches within the limits of the level', () => {
    const { engine, worker } = startEngine();

    engine.findMove(['e2e4', 'e7e5']);

    expect(worker.commands).toEqual([
      'position startpos moves e2e4 e7e5',
      'go depth 1 movetime 300',
    ]);
  });

  it('answers with the move of the engine once the think time has passed', async () => {
    const { engine, worker } = startEngine();
    const search = track(engine.findMove([]));

    worker.emit('info depth 1 score cp 20 pv e2e4');
    worker.emit('bestmove e2e4 ponder e7e5');
    await vi.advanceTimersByTimeAsync(LEVEL_1_THINK_TIME_MS - 1);
    expect(search.isSettled).toBe(false);

    await vi.advanceTimersByTimeAsync(1);
    expect(search).toEqual({ isSettled: true, value: 'e2e4' });
  });

  it('answers as soon as the engine does, once the think time has passed', async () => {
    const { engine, worker } = startEngine();
    const search = track(engine.findMove([]));

    await vi.advanceTimersByTimeAsync(LEVEL_1_THINK_TIME_MS * 2);
    expect(search.isSettled).toBe(false);

    worker.emit('bestmove d2d4');
    await vi.advanceTimersByTimeAsync(0);
    expect(search).toEqual({ isSettled: true, value: 'd2d4' });
  });

  it('answers null in a position without a move', async () => {
    const { engine, worker } = startEngine();
    const search = engine.findMove(['f2f3', 'e7e5', 'g2g4', 'd8h4']);

    worker.emit('bestmove (none)');
    await vi.advanceTimersByTimeAsync(LEVEL_1_THINK_TIME_MS);

    await expect(search).resolves.toBeNull();
  });

  it('skips the messages that do not end a search', async () => {
    const { engine, worker } = startEngine();
    const search = track(engine.findMove([]));

    for (const message of ['uciok', 'readyok', '', { percent: 1 }, undefined]) {
      worker.emit(message);
    }
    await vi.advanceTimersByTimeAsync(LEVEL_1_THINK_TIME_MS);

    expect(search.isSettled).toBe(false);
  });

  it('answers the searches in the order they were asked', async () => {
    const { engine, worker } = startEngine();
    const first = track(engine.findMove([]));
    const second = track(engine.findMove(['e2e4']));

    worker.emit('bestmove e2e4');
    worker.emit('bestmove c7c5');
    await vi.advanceTimersByTimeAsync(LEVEL_1_THINK_TIME_MS);

    expect(first.value).toBe('e2e4');
    expect(second.value).toBe('c7c5');
  });

  it('drops a bestmove that no search waits for', async () => {
    const { engine, worker } = startEngine();

    worker.emit('bestmove e2e4');
    const search = track(engine.findMove([]));
    await vi.advanceTimersByTimeAsync(LEVEL_1_THINK_TIME_MS);

    expect(search.isSettled).toBe(false);
  });
});

describe('cancel', () => {
  it('answers null at once and stops the engine thinking', async () => {
    const { engine, worker } = startEngine();
    const search = track(engine.findMove([]));
    worker.commands.length = 0;

    engine.cancel();
    await vi.advanceTimersByTimeAsync(0);

    expect(search).toEqual({ isSettled: true, value: null });
    expect(worker.commands).toEqual(['stop']);
  });

  it('drops the bestmove of the search given up, for the next search', async () => {
    const { engine, worker } = startEngine();
    engine.findMove([]);
    engine.cancel();
    const next = track(engine.findMove(['g1f3']));

    worker.emit('bestmove e2e4');
    await vi.advanceTimersByTimeAsync(LEVEL_1_THINK_TIME_MS);
    expect(next.isSettled).toBe(false);

    worker.emit('bestmove d7d5');
    await vi.advanceTimersByTimeAsync(0);
    expect(next.value).toBe('d7d5');
  });

  it('drops the bestmove of a search given up after its think time', async () => {
    const { engine, worker } = startEngine();
    const search = track(engine.findMove([]));
    await vi.advanceTimersByTimeAsync(LEVEL_1_THINK_TIME_MS);
    engine.cancel();

    worker.emit('bestmove e2e4');
    await vi.advanceTimersByTimeAsync(0);

    expect(search).toEqual({ isSettled: true, value: null });
  });

  it('gives up a search that the engine has answered, without a stop', async () => {
    const { engine, worker } = startEngine();
    const search = track(engine.findMove([]));
    worker.emit('bestmove e2e4');
    worker.commands.length = 0;

    engine.cancel();
    await vi.advanceTimersByTimeAsync(LEVEL_1_THINK_TIME_MS);

    expect(search.value).toBeNull();
    expect(worker.commands).toEqual([]);
  });

  it('sends nothing when no search is under way', () => {
    const { engine, worker } = startEngine();

    engine.cancel();

    expect(worker.commands).toEqual([]);
  });
});

describe('terminate', () => {
  it('stops the worker and answers null to the search under way', async () => {
    const { engine, worker } = startEngine();
    const search = track(engine.findMove([]));

    engine.terminate();
    await vi.advanceTimersByTimeAsync(0);

    expect(worker.isTerminated).toBe(true);
    expect(search).toEqual({ isSettled: true, value: null });
  });

  it('answers null to a later search without asking the worker', async () => {
    const { engine, worker } = startEngine();
    engine.terminate();

    await expect(engine.findMove([])).resolves.toBeNull();
    expect(worker.commands).toEqual([]);
  });

  it('does nothing the second time', () => {
    const { engine, worker } = startEngine();
    const terminate = vi.spyOn(worker, 'terminate');

    engine.terminate();
    engine.terminate();

    expect(terminate).toHaveBeenCalledOnce();
  });
});

describe('a failure of the worker', () => {
  it('fails the search under way', async () => {
    const { engine, worker } = startEngine();
    const search = engine.findMove([]);

    worker.fail();

    await expect(search).rejects.toThrow(ENGINE_FAILURE_MESSAGE);
  });

  it('fails every later search without asking the worker', async () => {
    const { engine, worker } = startEngine();
    worker.fail();

    await expect(engine.findMove([])).rejects.toThrow(ENGINE_FAILURE_MESSAGE);
    expect(worker.commands).toEqual([]);
  });

  it('leaves a search given up before it answered null', async () => {
    const { engine, worker } = startEngine();
    const search = track(engine.findMove([]));
    engine.cancel();

    worker.fail();
    await vi.advanceTimersByTimeAsync(0);

    expect(search).toEqual({ isSettled: true, value: null });
  });

  it('fails every search when the worker cannot start, and stops nothing', async () => {
    const createWorker = vi.fn(() => {
      throw new ReferenceError('Worker is not defined');
    });
    const engine = createEngine({ level: 4, createWorker });

    await expect(engine.findMove([])).rejects.toThrow(ENGINE_FAILURE_MESSAGE);
    expect(() => {
      engine.cancel();
      engine.terminate();
    }).not.toThrow();
  });
});
