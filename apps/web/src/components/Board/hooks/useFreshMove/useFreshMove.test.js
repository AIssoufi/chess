import { renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useFreshMove } from './useFreshMove.js';

/** A move numbered `ply`. */
function moveOf(ply) {
  return { ply, from: 'e2', to: 'e4' };
}

describe('useFreshMove', () => {
  it('finds no fresh move on the first render, with or without a last move', () => {
    expect(renderHook(() => useFreshMove(null)).result.current).toBeNull();
    expect(renderHook(() => useFreshMove(moveOf(12))).result.current).toBeNull();
  });

  it('gives the move that follows the last one, and keeps it while it stays the last one', () => {
    const { result, rerender } = renderHook(({ move }) => useFreshMove(move), {
      initialProps: { move: null },
    });

    const first = moveOf(1);
    rerender({ move: first });
    expect(result.current).toBe(first);

    rerender({ move: first });
    expect(result.current).toBe(first);

    const second = moveOf(2);
    rerender({ move: second });
    expect(result.current).toBe(second);
  });

  it('gives nothing for a jump of several moves, nor for a move back', () => {
    const { result, rerender } = renderHook(({ move }) => useFreshMove(move), {
      initialProps: { move: moveOf(3) },
    });

    rerender({ move: moveOf(6) });
    expect(result.current).toBeNull();

    rerender({ move: moveOf(5) });
    expect(result.current).toBeNull();
  });

  it('gives the first move of a new game', () => {
    const { result, rerender } = renderHook(({ move }) => useFreshMove(move), {
      initialProps: { move: moveOf(1) },
    });

    rerender({ move: null });
    expect(result.current).toBeNull();

    const first = moveOf(1);
    rerender({ move: first });
    expect(result.current).toBe(first);
  });
});
