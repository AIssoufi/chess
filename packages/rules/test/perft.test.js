import { describe, it, expect } from 'vitest';
import { PROMOTION_PIECE_TYPES } from '../src/moves/constants.js';
import { loadFen } from '../src/fen/utils.js';
import { PERFT_POSITIONS } from './helpers/perft/constants.js';

/**
 * The V8 coverage of `pnpm test:coverage` slows the deepest counts past the default 5 s timeout
 * on a CI runner.
 */
const PERFT_TIMEOUT_MS = 30_000;

const PERFT_CASES = PERFT_POSITIONS.flatMap(({ name, fen, nodeCounts }) =>
  nodeCounts.map((nodeCount, index) => ({ name, fen, depth: index + 1, nodeCount }))
);

/**
 * Plays a change on the game, counts the leaf nodes below it, then puts the game back as it was.
 *
 * @param {object} params
 * @param {import('../src/Chessboard.js').default} params.game The game, restored on return.
 * @param {number} params.depth The depth left after the change.
 * @param {() => unknown} params.play Plays the change, and returns a falsy value when refused.
 * @param {string} params.label The change, for the error message.
 * @returns {number} The leaf nodes below the change.
 */
function countAfter({ game, depth, play, label }) {
  const savedState = structuredClone({ ...game });
  if (!play()) throw new Error(`The model refused ${label}`);
  const nodeCount = countLeafNodes({ game, depth });
  Object.assign(game, savedState);
  return nodeCount;
}

/**
 * Counts the positions reached after `depth` moves through `move` and `promote`, each promotion
 * piece counting as a move of its own.
 *
 * @param {object} params
 * @param {import('../src/Chessboard.js').default} params.game The game, left unchanged.
 * @param {number} params.depth The number of moves to play.
 * @returns {number} The leaf node count.
 */
function countLeafNodes({ game, depth }) {
  const square = game.promotionSquare;
  if (square !== null) {
    return PROMOTION_PIECE_TYPES.reduce(
      (total, type) =>
        total +
        countAfter({
          game,
          depth,
          play: () => game.promote({ position: square, type }),
          label: `${square}=${type}`,
        }),
      0
    );
  }
  if (depth === 0) return 1;

  const ownSquares = [...game.board.entries()]
    .filter(([, piece]) => piece.color === game.currentColor)
    .map(([from]) => from);
  let nodeCount = 0;
  for (const from of ownSquares) {
    for (const to of game.getMoves(from)) {
      const play = () => game.move({ from, to });
      nodeCount += countAfter({ game, depth: depth - 1, play, label: `${from}-${to}` });
    }
  }
  return nodeCount;
}

describe('Perft', () => {
  it.each(PERFT_CASES)(
    'counts $nodeCount nodes in $name at depth $depth',
    ({ fen, depth, nodeCount }) => {
      expect(countLeafNodes({ game: loadFen(fen), depth })).toBe(nodeCount);
    },
    PERFT_TIMEOUT_MS
  );
});
