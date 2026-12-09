import { describe, expect, it } from 'vitest';
import { findUndoneMove } from './utils.js';

/** Moves of a game, with the squares that matter here. */
const E4 = Object.freeze({ ply: 1, from: 'e2', to: 'e4' });
const E5 = Object.freeze({ ply: 2, from: 'e7', to: 'e5' });
const NF3 = Object.freeze({ ply: 3, from: 'g1', to: 'f3' });

describe('findUndoneMove', () => {
  it('finds the only move taken back', () => {
    expect(findUndoneMove({ movesBeforeUndo: [E4, E5], moves: [E4] })).toBe(E5);
  });

  it('finds the first of the moves taken back together, the one of the player', () => {
    expect(findUndoneMove({ movesBeforeUndo: [E4, E5], moves: [] })).toBe(E4);
    expect(findUndoneMove({ movesBeforeUndo: [E4, E5, NF3], moves: [E4] })).toBe(E5);
  });

  it.each([
    ['as many moves as before', [E4, E5], [E4, E5]],
    ['more moves than before', [E4], [E4, E5]],
    ['no move before nor after', [], []],
  ])('finds none when the undo left %s', (_case, movesBeforeUndo, moves) => {
    expect(findUndoneMove({ movesBeforeUndo, moves })).toBeNull();
  });
});
