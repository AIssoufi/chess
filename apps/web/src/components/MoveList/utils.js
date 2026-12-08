/** The number of moves of a turn in the move list: one of white, then one of black. */
const MOVES_PER_TURN = 2;

/**
 * @typedef {object} MoveTurn
 * @property {number} number The number of the turn, from 1.
 * @property {import('../../game/types.js').PlayedMove | null} white The move of white.
 * @property {import('../../game/types.js').PlayedMove | null} black The move of black, `null`
 *   while black has not answered.
 */

/**
 * Groups the moves of a game by turn, white first, as the move list numbers them.
 *
 * @param {readonly import('../../game/types.js').PlayedMove[]} moves The moves, in order.
 * @returns {MoveTurn[]} One turn per pair of moves.
 * @example
 * getMoveTurns([e4, e5, nf3]);
 * // [{ number: 1, white: e4, black: e5 }, { number: 2, white: nf3, black: null }]
 */
export function getMoveTurns(moves) {
  const turns = [];
  for (let index = 0; index < moves.length; index += MOVES_PER_TURN) {
    turns.push({
      number: index / MOVES_PER_TURN + 1,
      white: moves[index],
      black: moves[index + 1] ?? null,
    });
  }
  return turns;
}
