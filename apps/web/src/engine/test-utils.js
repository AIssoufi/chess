import { vi } from 'vitest';

/**
 * @typedef {object} FakeSearch
 * @property {readonly string[]} moves The moves that the search was given, in UCI.
 * @property {(uci: string | null) => void} resolve Answers the search with a move.
 * @property {(error: Error) => void} reject Fails it, as a failure of the worker does.
 */

/**
 * @typedef {object} FakeEngineKit
 * @property {import('./engine.js').Engine} engine The fake engine, whose methods are spies.
 * @property {FakeSearch[]} searches The searches asked for, in order, which the test answers.
 * @property {import('vitest').Mock} startEngine Starts the fake engine: hand it to the source of a
 *   game against the computer in place of Stockfish.
 */

/**
 * Builds an engine that answers only when the test says, for the tests of the game against the
 * computer, which run no worker.
 *
 * @returns {FakeEngineKit} The engine, its searches and its start.
 */
export function createFakeEngine() {
  /** @type {FakeSearch[]} */
  const searches = [];
  const engine = {
    findMove: vi.fn(
      (moves) =>
        new Promise((resolve, reject) => {
          searches.push({ moves, resolve, reject });
        })
    ),
    cancel: vi.fn(),
    terminate: vi.fn(),
  };
  return { engine, searches, startEngine: vi.fn(() => engine) };
}
