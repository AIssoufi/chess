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
 * @param {boolean} [params.isAccepted] What `undo`, `declareDraw` and `resign` return.
 */
function createSource({ moves = [E4, E5], isAccepted = true } = {}) {
  return {
    view: { moves, lastMove: moves.at(-1) ?? null },
    canUndo: moves.length > 0,
    canDeclareDraw: true,
    canResign: true,
    undo: vi.fn(() => isAccepted),
    declareDraw: vi.fn(() => isAccepted),
    resign: vi.fn(() => isAccepted),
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

    expect(result.current.actions).toMatchObject({
      canUndo: false,
      canDeclareDraw: true,
      canResign: true,
    });
    expect(result.current.openModal).toBeNull();
    expect(result.current.focusesEndCard).toBe(false);
  });

  it.each([
    ['no undo, declareDraw nor resign', {}],
    ['values that are not functions', { undo: true, declareDraw: 'yes', resign: 1 }],
  ])('gives no callback for a source with %s', (_case, actions) => {
    const { view } = createSource();
    const flags = { canUndo: true, canDeclareDraw: true, canResign: true };
    const { result } = renderActions({ view, ...flags, ...actions });

    expect(result.current.actions).toEqual({
      canUndo: false,
      onUndo: undefined,
      canDeclareDraw: false,
      onDeclareDraw: undefined,
      canResign: false,
      onResign: undefined,
    });
  });

  it('offers « Abandonner » alone to a source that only resigns, as the computer', () => {
    const { view, resign } = createSource();
    const { result } = renderActions({ view, canResign: true, resign });

    expect(result.current.actions).toMatchObject({
      canUndo: false,
      onUndo: undefined,
      canDeclareDraw: false,
      onDeclareDraw: undefined,
      canResign: true,
    });
    expect(result.current.actions.onResign).toBeTypeOf('function');
  });

  it('offers what the source allows when it leaves its flags out', () => {
    const { view, undo, declareDraw, resign } = createSource();
    const { result } = renderActions({ view, undo, declareDraw, resign });

    expect(result.current.actions).toMatchObject({
      canUndo: false,
      canDeclareDraw: false,
      canResign: false,
    });
    expect(result.current.actions.onUndo).toBeTypeOf('function');
    expect(result.current.actions.onDeclareDraw).toBeTypeOf('function');
    expect(result.current.actions.onResign).toBeTypeOf('function');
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
    expect(result.current.openModal).toBe('draw');

    act(() => result.current.closeModal());

    expect(result.current.openModal).toBeNull();
    expect(source.declareDraw).not.toHaveBeenCalled();
  });

  it('ends the game on a confirmed draw, and gives the focus to the end of game card', () => {
    const { result, source } = renderActions();
    act(() => result.current.actions.onDeclareDraw());

    act(() => result.current.confirmModal());

    expect(source.declareDraw).toHaveBeenCalledTimes(1);
    expect(source.resign).not.toHaveBeenCalled();
    expect(result.current.openModal).toBeNull();
    expect(result.current.focusesEndCard).toBe(true);

    act(() => result.current.reset());

    expect(result.current.focusesEndCard).toBe(false);
  });

  it('opens the modal of the resignation, then closes it and the game goes on', () => {
    const { result, source, onAction } = renderActions();

    act(() => result.current.actions.onResign());

    expect(onAction).toHaveBeenCalledTimes(1);
    expect(result.current.openModal).toBe('resignation');

    act(() => result.current.closeModal());

    expect(result.current.openModal).toBeNull();
    expect(source.resign).not.toHaveBeenCalled();
    expect(result.current.focusesEndCard).toBe(false);
  });

  it('ends the game on a confirmed resignation, and gives the focus to the card', () => {
    const { result, source } = renderActions();
    act(() => result.current.actions.onResign());

    act(() => result.current.confirmModal());

    expect(source.resign).toHaveBeenCalledTimes(1);
    expect(source.declareDraw).not.toHaveBeenCalled();
    expect(result.current.openModal).toBeNull();
    expect(result.current.focusesEndCard).toBe(true);
  });

  it.each([
    ['draw', 'onDeclareDraw'],
    ['resignation', 'onResign'],
  ])('focuses no card when the source refuses the %s', (_case, opener) => {
    const { result } = renderActions(createSource({ isAccepted: false }));
    act(() => result.current.actions[opener]());

    act(() => result.current.confirmModal());

    expect(result.current.openModal).toBeNull();
    expect(result.current.focusesEndCard).toBe(false);
  });

  it('confirms nothing while no modal is open', () => {
    const { result, source } = renderActions();

    act(() => result.current.confirmModal());

    expect(source.declareDraw).not.toHaveBeenCalled();
    expect(source.resign).not.toHaveBeenCalled();
    expect(result.current.focusesEndCard).toBe(false);
  });

  it('closes the modal of the draw when a move is taken back or a new game starts', () => {
    const { result } = renderActions();
    act(() => result.current.actions.onDeclareDraw());

    act(() => result.current.actions.onUndo());

    expect(result.current.openModal).toBeNull();

    act(() => result.current.actions.onDeclareDraw());
    act(() => result.current.reset());

    expect(result.current.openModal).toBeNull();
  });

  it('works without onAction nor a board', () => {
    const source = createSource({ moves: [E4] });
    const { result } = renderHook(() => useGameActions({ source, boardRef: { current: null } }));

    expect(() => {
      act(() => result.current.actions.onUndo());
      act(() => result.current.actions.onDeclareDraw());
    }).not.toThrow();
    expect(result.current.openModal).toBe('draw');
  });
});
