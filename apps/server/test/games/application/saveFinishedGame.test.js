import { describe, expect, it, vi } from 'vitest';
import { saveFinishedGame } from '../../../src/games/application/saveFinishedGame.js';
import { UNFINISHED, makeFinishedGame } from '../../helpers/games.js';

/** The time of the save. */
const NOW = new Date('2026-12-26T18:00:00.000Z');

describe('saveFinishedGame', () => {
  it('keeps the game with its verdict and the date of the save', async () => {
    const finishedGame = makeFinishedGame({
      mode: 'computer',
      moves: UNFINISHED,
      ending: 'resignation',
      level: 4,
      playerColor: 'white',
    });
    const judge = vi.fn(async () => ({ result: 'black', endReason: 'resignation' }));
    const addGame = vi.fn(async () => {});

    const result = await saveFinishedGame({
      userId: 'ada',
      finishedGame,
      now: NOW,
      judge,
      addGame,
    });

    expect(result).toBe('saved');
    expect(judge).toHaveBeenCalledWith(finishedGame);
    expect(addGame.mock.calls).toEqual([
      [
        {
          userId: 'ada',
          game: {
            id: finishedGame.id,
            mode: 'computer',
            moves: UNFINISHED,
            level: 4,
            playerColor: 'white',
            result: 'black',
            endReason: 'resignation',
            endedAt: '2026-12-26T18:00:00.000Z',
          },
        },
      ],
    ]);
  });

  it('keeps nothing without a verdict', async () => {
    const addGame = vi.fn(async () => {});
    const result = await saveFinishedGame({
      userId: 'ada',
      finishedGame: makeFinishedGame(),
      now: NOW,
      judge: async () => null,
      addGame,
    });

    expect(result).toBe('refused');
    expect(addGame).not.toHaveBeenCalled();
  });
});
