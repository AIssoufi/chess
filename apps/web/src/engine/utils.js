import { BEST_MOVE_PATTERN, NO_MOVE } from './constants.js';
import { ENGINE_LEVELS } from './levels.js';

/**
 * Returns the strength of the engine at a level of the computer.
 *
 * @param {unknown} level The level, from 1 to 8.
 * @returns {Readonly<import('./levels.js').EngineLevel> | null} Its settings, or `null` for a value
 *   that is not the number of a level.
 * @example
 * getEngineLevel(1).depth; // 1
 * getEngineLevel(9); // null
 */
export function getEngineLevel(level) {
  const isLevel = Number.isInteger(level) && level >= 1 && level <= ENGINE_LEVELS.length;
  return isLevel ? ENGINE_LEVELS[level - 1] : null;
}

/**
 * Writes the UCI commands that set options of the engine, one per option.
 *
 * @param {Readonly<Record<string, string | number | boolean>>} options The value of each option, by
 *   name.
 * @returns {string[]} The commands, in the order of the options.
 * @example
 * buildOptionCommands({ 'Skill Level': 3 }); // ['setoption name Skill Level value 3']
 */
export function buildOptionCommands(options) {
  return Object.entries(options).map(([name, value]) => `setoption name ${name} value ${value}`);
}

/**
 * Writes the UCI command that hands the engine a game: the starting position and the moves played
 * since.
 *
 * @param {readonly string[]} moves The moves in UCI, in the order they were played.
 * @returns {string} The command.
 * @example
 * buildPositionCommand([]); // 'position startpos'
 * buildPositionCommand(['e2e4', 'e7e5']); // 'position startpos moves e2e4 e7e5'
 */
export function buildPositionCommand(moves) {
  const position = 'position startpos';
  return moves.length === 0 ? position : `${position} moves ${moves.join(' ')}`;
}

/**
 * Writes the UCI command that starts the search of a move, within the limits of a level.
 *
 * @param {object} params
 * @param {number | null} params.depth The deepest the search goes, `null` for no limit.
 * @param {number} params.thinkTimeMs The longest it takes, in milliseconds.
 * @returns {string} The command.
 * @example
 * buildGoCommand({ depth: 4, thinkTimeMs: 700 }); // 'go depth 4 movetime 700'
 * buildGoCommand({ depth: null, thinkTimeMs: 3000 }); // 'go movetime 3000'
 */
export function buildGoCommand({ depth, thinkTimeMs }) {
  const depthLimit = depth === null ? '' : ` depth ${depth}`;
  return `go${depthLimit} movetime ${thinkTimeMs}`;
}

/**
 * Reads the move that ends a search in a message of the engine.
 *
 * @param {unknown} message A message of the worker of the engine: a line of its output, or
 *   anything else that it may post, such as the progress of its download.
 * @returns {{ uci: string | null } | null} The move in UCI, `null` in a position without a move,
 *   or `null` itself for a message that does not end a search.
 * @example
 * readBestMove('bestmove e2e4 ponder e7e5'); // { uci: 'e2e4' }
 * readBestMove('bestmove (none)'); // { uci: null }
 * readBestMove('info depth 1 score cp 30'); // null
 */
export function readBestMove(message) {
  if (typeof message !== 'string') return null;
  const match = BEST_MOVE_PATTERN.exec(message);
  if (match === null) return null;
  const [, move] = match;
  return { uci: move === NO_MOVE ? null : move };
}
