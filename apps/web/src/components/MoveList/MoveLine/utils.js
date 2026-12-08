import { getMoveTurns } from '../utils.js';
import { MOVE_LINE_TURN_COUNT } from './constants.js';

/**
 * @typedef {object} MoveLineTurns
 * @property {import('../utils.js').MoveTurn[]} turns The last turns, in order.
 * @property {boolean} hasEarlierTurns Whether turns were played before them.
 */

/**
 * Picks the last turns of a game, which the line of the moves shows.
 *
 * @param {readonly import('../../../game/types.js').PlayedMove[]} moves The moves, in order.
 * @returns {MoveLineTurns} The last `MOVE_LINE_TURN_COUNT` turns, and whether others came first.
 * @example
 * getLastTurns(movesOfFiveTurns); // { turns: [turn3, turn4, turn5], hasEarlierTurns: true }
 * getLastTurns([]); // { turns: [], hasEarlierTurns: false }
 */
export function getLastTurns(moves) {
  const allTurns = getMoveTurns(moves);
  const turns = allTurns.slice(-MOVE_LINE_TURN_COUNT);
  return { turns, hasEarlierTurns: allTurns.length > turns.length };
}
