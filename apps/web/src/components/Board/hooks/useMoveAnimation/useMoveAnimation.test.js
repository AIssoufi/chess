import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MOTION_ATTRIBUTE } from '../../../../design-system/motion/constants.js';
import { applyMotion } from '../../../../design-system/motion/utils.js';
import { useMoveAnimation } from './useMoveAnimation.js';

/** A move of the knight of g1 to f3. */
const KNIGHT_MOVE = Object.freeze({ ply: 1, from: 'g1', to: 'f3', rook: null });

/** A kingside castling of white. */
const CASTLING = Object.freeze({ ply: 9, from: 'e1', to: 'g1', rook: { from: 'h1', to: 'f1' } });

/**
 * Builds a board of 600 px with a piece on each given square, whose `animate` is a spy.
 *
 * @param {string[]} squares The squares that hold a piece.
 */
function buildBoard(squares) {
  const board = document.createElement('div');
  Object.defineProperty(board, 'clientWidth', { value: 600 });
  const pieces = {};
  for (const square of squares) {
    const squareNode = document.createElement('button');
    squareNode.dataset.square = square;
    const piece = document.createElement('span');
    piece.dataset.piece = '';
    piece.animate = vi.fn();
    squareNode.append(piece);
    board.append(squareNode);
    pieces[square] = piece;
  }
  return { boardRef: { current: board }, pieces };
}

/** Makes the device ask for reduced motion, or not. */
function stubReducedMotion(matches) {
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({ matches }))
  );
}

describe('useMoveAnimation', () => {
  beforeEach(() => {
    stubReducedMotion(false);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    document.documentElement.removeAttribute(MOTION_ATTRIBUTE);
  });

  it('slides the piece of a fresh move from the square it left', () => {
    const { boardRef, pieces } = buildBoard(['f3']);

    renderHook(() => useMoveAnimation({ boardRef, freshMove: KNIGHT_MOVE, orientation: 'white' }));

    expect(pieces.f3.animate).toHaveBeenCalledTimes(1);
    const [keyframes, options] = pieces.f3.animate.mock.calls[0];
    expect(keyframes[0]).toEqual({ transform: 'translate(75px, 150px)' });
    expect(options.duration).toBe(220);
  });

  it('makes the rook of a castling jump too', () => {
    const { boardRef, pieces } = buildBoard(['g1', 'f1']);

    renderHook(() => useMoveAnimation({ boardRef, freshMove: CASTLING, orientation: 'white' }));

    expect(pieces.g1.animate).toHaveBeenCalledTimes(1);
    expect(pieces.f1.animate.mock.calls[0][1]).toMatchObject({ delay: 80 });
  });

  it('fades the piece in under reduced motion', () => {
    stubReducedMotion(true);
    const { boardRef, pieces } = buildBoard(['f3']);

    renderHook(() => useMoveAnimation({ boardRef, freshMove: KNIGHT_MOVE, orientation: 'white' }));

    expect(pieces.f3.animate.mock.calls[0][0]).toEqual([{ opacity: 0 }, { opacity: 1 }]);
  });

  it('fades the piece in when the setting reduces the motion of the page', () => {
    stubReducedMotion(false);
    applyMotion(true);
    const { boardRef, pieces } = buildBoard(['f3']);

    renderHook(() => useMoveAnimation({ boardRef, freshMove: KNIGHT_MOVE, orientation: 'white' }));

    expect(pieces.f3.animate.mock.calls[0][0]).toEqual([{ opacity: 0 }, { opacity: 1 }]);
  });

  it('slides the piece when the page keeps every effect, whatever the device', () => {
    stubReducedMotion(true);
    applyMotion(false);
    const { boardRef, pieces } = buildBoard(['f3']);

    renderHook(() => useMoveAnimation({ boardRef, freshMove: KNIGHT_MOVE, orientation: 'white' }));

    expect(pieces.f3.animate.mock.calls[0][1].duration).toBe(220);
  });

  it('slides the piece without matchMedia', () => {
    vi.stubGlobal('matchMedia', undefined);
    const { boardRef, pieces } = buildBoard(['f3']);

    renderHook(() => useMoveAnimation({ boardRef, freshMove: KNIGHT_MOVE, orientation: 'white' }));

    expect(pieces.f3.animate.mock.calls[0][1].duration).toBe(220);
  });

  it('settles a dropped piece from where the player let go of it, then forgets the drop', () => {
    const { boardRef, pieces } = buildBoard(['f3']);
    const droppedMoveRef = { current: { from: 'g1', to: 'f3', position: { x: 10, y: -5 } } };

    renderHook(() =>
      useMoveAnimation({ boardRef, freshMove: KNIGHT_MOVE, orientation: 'white', droppedMoveRef })
    );

    const [keyframes] = pieces.f3.animate.mock.calls[0];
    expect(keyframes[0]).toEqual({ transform: 'translate(10px, -5px)' });
    expect(droppedMoveRef.current).toBeNull();
  });

  it('settles a dropped piece above every layer of the page, then puts it back in the board', () => {
    const { boardRef, pieces } = buildBoard(['g1', 'f1']);
    const settles = [];
    for (const piece of Object.values(pieces)) {
      piece.showPopover = vi.fn();
      piece.animate = vi.fn(() => {
        const animation = {};
        settles.push(animation);
        return animation;
      });
    }
    const droppedMoveRef = { current: { from: 'e1', to: 'g1', position: { x: 10, y: -5 } } };

    renderHook(() =>
      useMoveAnimation({ boardRef, freshMove: CASTLING, orientation: 'white', droppedMoveRef })
    );

    // The king the player dropped rises; the rook that jumps over it stays in the board.
    expect(pieces.g1.hasAttribute('popover')).toBe(true);
    expect(pieces.f1.hasAttribute('popover')).toBe(false);
    expect(settles).toHaveLength(2);
    settles[0].onfinish();
    expect(pieces.g1.hasAttribute('popover')).toBe(false);

    pieces.g1.showPopover.mockClear();
    renderHook(() =>
      useMoveAnimation({
        boardRef,
        freshMove: { ...CASTLING, ply: 10 },
        orientation: 'white',
        droppedMoveRef: { current: { from: 'e1', to: 'g1', position: { x: 0, y: 0 } } },
      })
    );
    expect(pieces.g1.showPopover).toHaveBeenCalledTimes(1);
    settles[2].oncancel();
    expect(pieces.g1.hasAttribute('popover')).toBe(false);
  });

  it('lifts neither a piece played otherwise, nor a dropped one whose animation does not play', () => {
    const { boardRef, pieces } = buildBoard(['f3']);
    pieces.f3.showPopover = vi.fn();

    renderHook(() => useMoveAnimation({ boardRef, freshMove: KNIGHT_MOVE, orientation: 'white' }));
    renderHook(() =>
      useMoveAnimation({
        boardRef,
        freshMove: { ...KNIGHT_MOVE, ply: 3 },
        orientation: 'white',
        droppedMoveRef: { current: { from: 'g1', to: 'f3', position: { x: 10, y: -5 } } },
      })
    );

    expect(pieces.f3.animate).toHaveBeenCalledTimes(2);
    expect(pieces.f3.showPopover).not.toHaveBeenCalled();
  });

  it('forgets a drop that no move follows, such as a pawn that asks for its new piece', () => {
    const { boardRef, pieces } = buildBoard(['f3']);
    const droppedMoveRef = { current: { from: 'g1', to: 'f3', position: { x: 10, y: -5 } } };
    const { rerender } = renderHook(
      ({ freshMove }) =>
        useMoveAnimation({ boardRef, freshMove, orientation: 'white', droppedMoveRef }),
      { initialProps: { freshMove: null } }
    );
    expect(droppedMoveRef.current).toBeNull();

    rerender({ freshMove: KNIGHT_MOVE });

    const [keyframes] = pieces.f3.animate.mock.calls[0];
    expect(keyframes[0]).toEqual({ transform: 'translate(75px, 150px)' });
  });

  it('plays each move once, even when the board turns while it lasts', () => {
    const { boardRef, pieces } = buildBoard(['f3']);
    const { rerender } = renderHook(
      ({ orientation }) => useMoveAnimation({ boardRef, freshMove: KNIGHT_MOVE, orientation }),
      { initialProps: { orientation: 'white' } }
    );

    rerender({ orientation: 'black' });

    expect(pieces.f3.animate).toHaveBeenCalledTimes(1);
  });

  it('animates nothing without a fresh move, a board or a piece that can animate', () => {
    const { boardRef, pieces } = buildBoard(['f3']);
    renderHook(() => useMoveAnimation({ boardRef, freshMove: null, orientation: 'white' }));
    expect(pieces.f3.animate).not.toHaveBeenCalled();

    const missingBoard = { current: null };
    expect(() =>
      renderHook(() =>
        useMoveAnimation({ boardRef: missingBoard, freshMove: KNIGHT_MOVE, orientation: 'white' })
      )
    ).not.toThrow();

    const emptyBoard = buildBoard([]);
    expect(() =>
      renderHook(() =>
        useMoveAnimation({
          boardRef: emptyBoard.boardRef,
          freshMove: KNIGHT_MOVE,
          orientation: 'white',
        })
      )
    ).not.toThrow();
  });
});
