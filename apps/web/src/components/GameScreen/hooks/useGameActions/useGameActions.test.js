import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useGameActions } from './useGameActions.js';

/** A move of the fake game, as `playMove` describes it, with the squares that matter here. */
const E4 = Object.freeze({ ply: 1, from: 'e2', to: 'e4' });
const E5 = Object.freeze({ ply: 2, from: 'e7', to: 'e5' });

/**
 * Builds a fake game source after some moves, whose actions succeed unless told otherwise.
 *
 * @param {object} [params]
 * @param {object[]} [params.moves] The moves played.
 * @param {boolean} [params.isAccepted] What `undo` and `declareDraw` return.
 */
function createSource({ moves = [E4, E5], isAccepted = true } = {}) {
  return {
    view: { moves, lastMove: moves.at(-1) ?? null },
    canUndo: moves.length > 0,
    canDeclareDraw: true,
    undo: vi.fn(() => isAccepted),
    declareDraw: vi.fn(() => isAccepted),
  };
}

/** Renders the hook on a source, with a fake board and a spy for `onAction`. */
function renderActions(source = createSource()) {
  const boardRef = { current: { focusSquare: vi.fn() } };
  const onAction = vi.fn();
  const hook = renderHook(() => useGameActions({ source, boardRef, onAction }));
  return { ...hook, source, focusSquare: boardRef.current.focusSquare, onAction };
}

describe('useGameActions', () => {
  it('offers what the source allows, with the modal closed', () => {
    const { result } = renderActions(createSource({ moves: [] }));

    expect(result.current.actions).toMatchObject({ canUndo: false, canDeclareDraw: true });
    expect(result.current.isDrawModalOpen).toBe(false);
    expect(result.current.focusesEndCard).toBe(false);
  });

  it.each([
    ['no undo nor declareDraw', {}],
    ['values that are not functions', { undo: true, declareDraw: 'yes' }],
  ])('gives no callback for a source with %s, such as the computer', (_case, actions) => {
    const { view } = createSource();
    const { result } = renderActions({ view, canUndo: true, canDeclareDraw: true, ...actions });

    expect(result.current.actions).toEqual({
      canUndo: false,
      onUndo: undefined,
      canDeclareDraw: false,
      onDeclareDraw: undefined,
    });
  });

  it('offers what the source allows when it leaves its flags out', () => {
    const { view, undo, declareDraw } = createSource();
    const { result } = renderActions({ view, undo, declareDraw });

    expect(result.current.actions).toMatchObject({ canUndo: false, canDeclareDraw: false });
    expect(result.current.actions.onUndo).toBeTypeOf('function');
    expect(result.current.actions.onDeclareDraw).toBeTypeOf('function');
  });

  it('takes back a move at once, after the screen forgot its selection', () => {
    const { result, source, onAction, focusSquare } = renderActions();

    act(() => result.current.actions.onUndo());

    expect(onAction).toHaveBeenCalledTimes(1);
    expect(source.undo).toHaveBeenCalledTimes(1);
    expect(focusSquare).not.toHaveBeenCalled();
  });

  it('gives the focus to the piece that came back when no move is left to take back', () => {
    const { result, focusSquare } = renderActions(createSource({ moves: [E4] }));

    act(() => result.current.actions.onUndo());

    expect(focusSquare).toHaveBeenCalledWith('e2');
  });

  it('moves no focus when the source takes back nothing', () => {
    const { result, focusSquare } = renderActions(createSource({ moves: [E4], isAccepted: false }));

    act(() => result.current.actions.onUndo());

    expect(focusSquare).not.toHaveBeenCalled();
  });

  it('opens the modal of the draw, then closes it without a draw', () => {
    const { result, source, onAction } = renderActions();

    act(() => result.current.actions.onDeclareDraw());

    expect(onAction).toHaveBeenCalledTimes(1);
    expect(result.current.isDrawModalOpen).toBe(true);

    act(() => result.current.closeDrawModal());

    expect(result.current.isDrawModalOpen).toBe(false);
    expect(source.declareDraw).not.toHaveBeenCalled();
  });

  it('ends the game on a confirmed draw, and gives the focus to the end of game card', () => {
    const { result, source } = renderActions();
    act(() => result.current.actions.onDeclareDraw());

    act(() => result.current.confirmDraw());

    expect(source.declareDraw).toHaveBeenCalledTimes(1);
    expect(result.current.isDrawModalOpen).toBe(false);
    expect(result.current.focusesEndCard).toBe(true);

    act(() => result.current.reset());

    expect(result.current.focusesEndCard).toBe(false);
  });

  it('focuses no card when the source declares no draw', () => {
    const { result } = renderActions(createSource({ isAccepted: false }));
    act(() => result.current.actions.onDeclareDraw());

    act(() => result.current.confirmDraw());

    expect(result.current.isDrawModalOpen).toBe(false);
    expect(result.current.focusesEndCard).toBe(false);
  });

  it('closes the modal of the draw when a move is taken back or a new game starts', () => {
    const { result } = renderActions();
    act(() => result.current.actions.onDeclareDraw());

    act(() => result.current.actions.onUndo());

    expect(result.current.isDrawModalOpen).toBe(false);

    act(() => result.current.actions.onDeclareDraw());
    act(() => result.current.reset());

    expect(result.current.isDrawModalOpen).toBe(false);
  });

  it('works without onAction nor a board', () => {
    const source = createSource({ moves: [E4] });
    const { result } = renderHook(() => useGameActions({ source, boardRef: { current: null } }));

    expect(() => {
      act(() => result.current.actions.onUndo());
      act(() => result.current.actions.onDeclareDraw());
    }).not.toThrow();
    expect(result.current.isDrawModalOpen).toBe(true);
  });
});
