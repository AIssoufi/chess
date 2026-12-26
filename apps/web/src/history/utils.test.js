import { describe, expect, it } from 'vitest';
import { FOOLS_MATE, playGame } from '../game/test-utils.js';
import { getChosenEnding, toFinishedGame } from './utils.js';

/** The id of the game of these tests. */
const GAME_ID = '0b9f1f3e-6c1f-4b8e-9d0a-3f5b2c7d8e9f';

describe('getChosenEnding', () => {
  it('names the endings that the players chose', () => {
    expect(getChosenEnding({ outcome: 'resignation', drawReason: null })).toBe('resignation');
    expect(getChosenEnding({ outcome: 'draw', drawReason: 'agreement' })).toBe('agreement');
  });

  it.each([
    ['checkmate', null],
    ['stalemate', null],
    ['draw', 'threefold-repetition'],
    ['draw', 'fifty-move-rule'],
    ['draw', 'insufficient-material'],
  ])('leaves out %s (%s), which the last position tells', (outcome, drawReason) => {
    expect(getChosenEnding({ outcome, drawReason })).toBeNull();
  });
});

describe('toFinishedGame', () => {
  it('describes a game on one screen without a level nor a side', () => {
    const { view } = playGame(FOOLS_MATE);

    expect(toFinishedGame({ id: GAME_ID, mode: 'local', view })).toEqual({
      id: GAME_ID,
      mode: 'local',
      moves: [...FOOLS_MATE],
      ending: null,
      level: null,
      playerColor: null,
    });
  });

  it('gives the level of the computer and the side of the player', () => {
    const { view } = playGame(FOOLS_MATE);

    expect(
      toFinishedGame({ id: GAME_ID, mode: 'computer', view, level: 4, playerColor: 'black' })
    ).toMatchObject({ mode: 'computer', level: 4, playerColor: 'black' });
  });
});
