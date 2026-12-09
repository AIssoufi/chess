import { useCallback, useMemo, useState } from 'react';
import { readReviewView } from '../../../../game/view/utils.js';
import { getShownPly } from '../../../MoveList/utils.js';

/**
 * @typedef {object} Review
 * @property {number} shownPly The number of the move whose position the board shows: the move
 *   under review, or the last move, the current position; `0` before the first move.
 * @property {boolean} isReviewing Whether the board shows a past position rather than the current
 *   one.
 * @property {import('../../../../game/types.js').GameView} shownView The position shown: the past
 *   position under review, whose pieces take no move, or the game itself.
 * @property {(ply: number) => void} showMove Shows the position after a move; the last move, or a
 *   number that is not one of a move of the game, shows the current position.
 * @property {() => void} stopReview Shows the current position again.
 */

/**
 * Handles the review of the past positions of a game on the game screen: the move list shows the
 * position after any of its moves, read-only, and the last move shows the current position again.
 * The game goes on behind the review, such as the computer that answers, and a review whose move
 * the game no longer has, after an undo, ends by itself.
 *
 * @param {import('../../../../game/types.js').GameView} view The game, as its source shows it.
 * @returns {Review} The position shown, and what changes it.
 * @example
 * const { shownView, shownPly, showMove } = useReview(source.view);
 * return <Board pieces={shownView.pieces} />;
 */
export function useReview(view) {
  const [reviewPly, setReviewPly] = useState(null);
  const { moves } = view;
  const moveCount = moves.length;
  const pastPly = getShownPly({ ply: reviewPly, moveCount });
  const hasPastMove = pastPly < moveCount;

  // A review whose move the game no longer has ends now, rather than coming back on a later move.
  if (reviewPly !== null && !hasPastMove) setReviewPly(null);

  const reviewView = useMemo(
    () => (hasPastMove ? readReviewView({ moves, ply: pastPly }) : null),
    [hasPastMove, moves, pastPly]
  );
  const isReviewing = reviewView !== null;

  const showMove = useCallback(
    /** @param {number} ply */
    (ply) => {
      const isPastMove = getShownPly({ ply, moveCount }) < moveCount;
      setReviewPly(isPastMove ? ply : null);
    },
    [moveCount]
  );
  const stopReview = useCallback(() => setReviewPly(null), []);

  return {
    shownPly: isReviewing ? pastPly : moveCount,
    isReviewing,
    shownView: reviewView ?? view,
    showMove,
    stopReview,
  };
}
