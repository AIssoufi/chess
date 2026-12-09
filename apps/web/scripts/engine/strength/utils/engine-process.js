import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { UCI_COMMANDS } from '../../../../src/engine/constants.js';
import {
  buildGoCommand,
  buildOptionCommands,
  buildPositionCommand,
  getEngineLevel,
  readBestMove,
} from '../../../../src/engine/utils.js';
import { ENGINE_PROCESS_PATH, QUIT_COMMAND } from '../constants.js';

/**
 * @typedef {object} EngineProcess
 * @property {(moves: readonly string[]) => Promise<string | null>} findMove Asks for the move of
 *   the side to play after moves in UCI from the starting position, one search at a time. Resolves
 *   with the move in UCI, `null` in a position without a move, and rejects when the engine has
 *   stopped or a search is already under way.
 * @property {() => void} quit Stops the engine.
 */

/**
 * @typedef {object} StartEngineProcessParams
 * @property {number} level The level of the computer, from 1 to 8, whose settings the engine
 *   takes.
 * @property {string} [enginePath] The script of the engine: the one the site serves by default.
 */

/**
 * Starts the engine of the site in a Node.js process, at the strength of a level, and speaks UCI
 * with it through the same commands as the site (`src/engine/engine.js`): the options of the level
 * once, then, for each move, the position and `go` within its depth and its think time. The site
 * also waits until the think time has passed before it plays a quick answer; the script does not,
 * since the wait changes no move.
 *
 * @param {StartEngineProcessParams} params
 * @returns {EngineProcess} The engine.
 * @throws {RangeError} For a level that is not one of the computer.
 */
export function startEngineProcess({ level, enginePath = ENGINE_PROCESS_PATH }) {
  const settings = getEngineLevel(level);
  if (settings === null) throw new RangeError(`Not a level of the computer: ${level}`);

  const child = spawn(process.execPath, [enginePath], { stdio: ['pipe', 'pipe', 'ignore'] });
  /** @type {{ resolve: (uci: string | null) => void, reject: (error: Error) => void } | null} */
  let search = null;
  /** @type {Error | null} */
  let failure = null;

  /** @param {Error} error */
  const fail = (error) => {
    failure ??= error;
    const failedSearch = search;
    search = null;
    failedSearch?.reject(failure);
  };

  /** @param {string} command */
  const send = (command) => child.stdin.write(`${command}\n`);

  createInterface({ input: child.stdout }).on('line', (line) => {
    const bestMove = readBestMove(line);
    const isAwaitedAnswer = bestMove !== null && search !== null;
    if (!isAwaitedAnswer) return;
    const answeredSearch = search;
    search = null;
    answeredSearch.resolve(bestMove.uci);
  });
  child.on('error', fail);
  child.on('exit', (code) => fail(new Error(`The engine stopped, with code ${code}`)));
  // A write after the engine stopped fails on its input; the exit reports it already.
  child.stdin.on('error', () => {});

  [
    UCI_COMMANDS.uci,
    ...buildOptionCommands(settings.options),
    UCI_COMMANDS.newGame,
    UCI_COMMANDS.isReady,
  ].forEach(send);

  return {
    findMove(moves) {
      if (failure !== null) return Promise.reject(failure);
      if (search !== null) return Promise.reject(new Error('The engine is already searching'));
      return new Promise((resolve, reject) => {
        search = { resolve, reject };
        send(buildPositionCommand(moves));
        send(buildGoCommand(settings));
      });
    },
    quit() {
      if (failure === null) send(QUIT_COMMAND);
      child.kill();
    },
  };
}
