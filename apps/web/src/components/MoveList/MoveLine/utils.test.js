import { describe, expect, it } from 'vitest';
import { playGame } from '../../../game/test-utils.js';
import { getLastTurns } from './utils.js';

/** The moves of the first four turns of an Italian game, then the first move of the fifth. */
const ITALIAN = Object.freeze([
  'e2e4',
  'e7e5',
  'g1f3',
  'b8c6',
  'f1c4',
  'g8f6',
  'f3g5',
  'd7d5',
  'e4d5',
]);

/** Reads the turns as their number and the notation of their moves. */
function readTurns(turns) {
  return turns.map(({ number, white, black }) => [number, white?.notation, black?.notation]);
}

describe('getLastTurns', () => {
  it('picks nothing before the first move', () => {
    expect(getLastTurns([])).toEqual({ turns: [], hasEarlierTurns: false });
  });

  it('picks every turn up to three, without earlier turns', () => {
    const { moves } = playGame(ITALIAN.slice(0, 6));

    const { turns, hasEarlierTurns } = getLastTurns(moves);

    expect(readTurns(turns)).toEqual([
      [1, 'e4', 'e5'],
      [2, 'Cf3', 'Cc6'],
      [3, 'Fc4', 'Cf6'],
    ]);
    expect(hasEarlierTurns).toBe(false);
  });

  it('picks the last three turns once a fourth starts, black yet to answer', () => {
    const { moves } = playGame(ITALIAN.slice(0, 7));

    const { turns, hasEarlierTurns } = getLastTurns(moves);

    expect(readTurns(turns)).toEqual([
      [2, 'Cf3', 'Cc6'],
      [3, 'Fc4', 'Cf6'],
      [4, 'Cg5', undefined],
    ]);
    expect(hasEarlierTurns).toBe(true);
  });

  it('picks the last three turns of a longer game', () => {
    const { moves } = playGame(ITALIAN);

    const { turns, hasEarlierTurns } = getLastTurns(moves);

    expect(turns.map(({ number }) => number)).toEqual([3, 4, 5]);
    expect(hasEarlierTurns).toBe(true);
  });
});
