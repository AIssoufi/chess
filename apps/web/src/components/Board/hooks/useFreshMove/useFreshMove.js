import { useState } from 'react';

/**
 * Tells whether the last move was just played, rather than found as it was: a move is fresh when
 * its number follows the one of the last move of the render before. The board animates a fresh
 * move only, so that a reload or a flip of the board replays nothing.
 *
 * @param {import('../../../../game/types.js').PlayedMove | null} lastMove The last move of the
 *   game, `null` before the first one.
 * @returns {import('../../../../game/types.js').PlayedMove | null} The last move while it is fresh,
 *   otherwise `null`.
 */
export function useFreshMove(lastMove) {
  const ply = lastMove?.ply ?? 0;
  const [tracked, setTracked] = useState({ ply, isFresh: false });
  let current = tracked;
  if (tracked.ply !== ply) {
    // The number of the last move changed since the render before: remember it during this render,
    // as React allows, rather than in an effect that would show the stale value first.
    current = { ply, isFresh: ply === tracked.ply + 1 };
    setTracked(current);
  }
  return current.isFresh ? lastMove : null;
}
