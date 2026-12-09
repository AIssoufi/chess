import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { FOOLS_MATE, playGame } from '../../../../game/test-utils.js';
import { useReview } from './useReview.js';

/**
 * Renders the hook on a game; its `rerender` takes the game as its source changed it.
 *
 * @param {readonly string[]} ucis The moves of the game.
 */
function renderReview(ucis) {
  const hook = renderHook(({ view }) => useReview(view), {
    initialProps: { view: playGame(ucis).view },
  });
  const rerender = (nextUcis) => hook.rerender({ view: playGame(nextUcis).view });
  return { ...hook, rerender };
}

describe('useReview', () => {
  it('shows the current position at first', () => {
    const { view } = playGame(FOOLS_MATE);
    const { result } = renderHook(() => useReview(view));

    expect(result.current.shownPly).toBe(4);
    expect(result.current.isReviewing).toBe(false);
    expect(result.current.shownView).toBe(view);
  });

  it('shows the position after a past move, whose pieces take no move', () => {
    const { result } = renderReview(['e2e4', 'e7e5', 'g1f3']);

    act(() => result.current.showMove(1));

    expect(result.current.shownPly).toBe(1);
    expect(result.current.isReviewing).toBe(true);
    expect(result.current.shownView.lastMove.notation).toBe('e4');
    expect(result.current.shownView.pieces.e5).toBeUndefined();
    expect(result.current.shownView.legalMoves).toEqual({});
  });

  it('shows the current position again with the last move, or with stopReview', () => {
    const { result } = renderReview(['e2e4', 'e7e5', 'g1f3']);
    act(() => result.current.showMove(2));

    act(() => result.current.showMove(3));

    expect(result.current.isReviewing).toBe(false);
    expect(result.current.shownPly).toBe(3);

    act(() => result.current.showMove(1));
    act(() => result.current.stopReview());

    expect(result.current.isReviewing).toBe(false);
    expect(result.current.shownView.lastMove.notation).toBe('Cf3');
  });

  it.each([
    ['past the last move', 9],
    ['before the first move', 0],
    ['not whole', 1.5],
    ['not a number', Number.NaN],
    ['missing', undefined],
  ])('shows the current position for a number %s', (_, ply) => {
    const { result } = renderReview(['e2e4', 'e7e5', 'g1f3']);
    act(() => result.current.showMove(1));

    act(() => result.current.showMove(ply));

    expect(result.current.isReviewing).toBe(false);
    expect(result.current.shownPly).toBe(3);
  });

  it('keeps the past position while the game goes on behind it', () => {
    const { result, rerender } = renderReview(['e2e4', 'e7e5']);
    act(() => result.current.showMove(1));

    rerender(['e2e4', 'e7e5', 'g1f3']);

    expect(result.current.shownPly).toBe(1);
    expect(result.current.shownView.lastMove.notation).toBe('e4');
  });

  it('ends a review whose move the game no longer has, for good', () => {
    const { result, rerender } = renderReview(['e2e4', 'e7e5', 'g1f3']);
    act(() => result.current.showMove(2));

    rerender(['e2e4']);

    expect(result.current.isReviewing).toBe(false);
    expect(result.current.shownPly).toBe(1);

    rerender(['e2e4', 'e7e5', 'g1f3']);

    expect(result.current.isReviewing).toBe(false);
    expect(result.current.shownPly).toBe(3);
  });

  it('shows nothing to review before the first move', () => {
    const { result } = renderReview([]);

    act(() => result.current.showMove(1));

    expect(result.current.isReviewing).toBe(false);
    expect(result.current.shownPly).toBe(0);
  });
});
