import { describe, expect, it } from 'vitest';
import { getMoveTurns } from './utils.js';

const E4 = Object.freeze({ ply: 1, notation: 'e4' });
const E5 = Object.freeze({ ply: 2, notation: 'e5' });
const NF3 = Object.freeze({ ply: 3, notation: 'Cf3' });

describe('getMoveTurns', () => {
  it('pairs the moves by turn, white first', () => {
    expect(getMoveTurns([E4, E5, NF3])).toEqual([
      { number: 1, white: E4, black: E5 },
      { number: 2, white: NF3, black: null },
    ]);
  });

  it('gives one full turn for two moves', () => {
    expect(getMoveTurns([E4, E5])).toEqual([{ number: 1, white: E4, black: E5 }]);
  });

  it('gives no turn without moves', () => {
    expect(getMoveTurns([])).toEqual([]);
  });
});
